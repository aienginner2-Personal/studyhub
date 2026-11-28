const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const environment = require('../config/environment');
const { recordEvent } = require('../middleware/analytics');

/**
 * Register a new Student
 */
async function registerStudent(req, res) {
  try {
    const {
      full_name,
      registration_number,
      user_id,
      password,
      department = 'CSE Core',
      year = 1,
      security_question = 'What is your primary high school name?',
      security_answer = 'Engineering'
    } = req.body;

    // Check if User ID or Registration Number already exists
    const existingUser = await db.get(
      'SELECT id, user_id, registration_number FROM students WHERE user_id = ? OR registration_number = ?',
      [user_id.trim().toLowerCase(), registration_number.trim().toUpperCase()]
    );

    if (existingUser) {
      if (existingUser.user_id === user_id.trim().toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: 'This User ID is already taken. Please choose another unique User ID.'
        });
      }
      if (existingUser.registration_number === registration_number.trim().toUpperCase()) {
        return res.status(409).json({
          success: false,
          message: 'An account with this Registration Number already exists.'
        });
      }
    }

    // Hash password with bcrypt salt factor 10
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const answerHash = await bcrypt.hash(security_answer.trim().toLowerCase(), salt);

    // Normalize department
    const deptNorm = department.includes('AI') ? 'aiml' : 'cse';

    // Insert student record
    const result = await db.run(
      `INSERT INTO students (
        full_name, registration_number, user_id, password_hash, 
        department, year, security_question, security_answer_hash, 
        account_status, login_count, last_login_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, CURRENT_TIMESTAMP)`,
      [
        full_name.trim(),
        registration_number.trim().toUpperCase(),
        user_id.trim().toLowerCase(),
        passwordHash,
        deptNorm,
        parseInt(year, 10) || 1,
        security_question,
        answerHash
      ]
    );

    const studentId = result.lastID;

    // Issue JWT Token
    const token = jwt.sign(
      {
        id: studentId,
        user_id: user_id.trim().toLowerCase(),
        role: 'student'
      },
      environment.jwtStudentSecret,
      { expiresIn: environment.jwtExpiresIn }
    );

    // Record analytics event
    await recordEvent('new_registration', { userId: user_id.trim().toLowerCase(), req });

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to StudyHub.',
      token,
      student: {
        id: studentId,
        full_name: full_name.trim(),
        registration_number: registration_number.trim().toUpperCase(),
        user_id: user_id.trim().toLowerCase(),
        department: deptNorm,
        year: parseInt(year, 10) || 1
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to complete student registration. Please try again later.'
    });
  }
}

/**
 * Student Login
 */
async function loginStudent(req, res) {
  try {
    const { user_id, password } = req.body;

    const student = await db.get(
      'SELECT * FROM students WHERE user_id = ?',
      [user_id.trim().toLowerCase()]
    );

    if (!student) {
      return res.status(401).json({
        success: false,
        message: 'Invalid User ID or Password.'
      });
    }

    if (student.account_status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive or suspended. Please contact the administrator.'
      });
    }

    // Verify password (supports bcrypt hash and plain-text fallback with auto-upgrade)
    let isMatch = false;
    const storedStudentHash = student.password_hash || '';
    if (storedStudentHash.startsWith('$2a$') || storedStudentHash.startsWith('$2b$')) {
      try {
        isMatch = await bcrypt.compare(password, storedStudentHash);
      } catch (e) {
        isMatch = false;
      }
    } else {
      isMatch = (password === storedStudentHash);
      if (isMatch) {
        try {
          const salt = await bcrypt.genSalt(10);
          const upgraded = await bcrypt.hash(password, salt);
          await db.run('UPDATE students SET password_hash = ? WHERE id = ?', [upgraded, student.id]);
        } catch (e) {}
      }
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid User ID or Password.'
      });
    }

    // Update login count & last login timestamp
    await db.run(
      `UPDATE students 
       SET login_count = login_count + 1, last_login_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [student.id]
    );

    // Issue JWT Token
    const token = jwt.sign(
      {
        id: student.id,
        user_id: student.user_id,
        role: 'student'
      },
      environment.jwtStudentSecret,
      { expiresIn: environment.jwtExpiresIn }
    );

    // Record login analytics
    await recordEvent('login', { userId: student.user_id, req });

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      student: {
        id: student.id,
        full_name: student.full_name,
        registration_number: student.registration_number,
        user_id: student.user_id,
        department: student.department,
        year: student.year,
        last_login_at: student.last_login_at
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Login failed due to a server error. Please try again.'
    });
  }
}

/**
 * Get current Student Profile
 */
async function getStudentProfile(req, res) {
  try {
    const student = await db.get(
      'SELECT id, full_name, registration_number, user_id, department, year, account_status, login_count, last_login_at, created_at FROM students WHERE id = ?',
      [req.student.id]
    );

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    return res.json({
      success: true,
      student
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve profile.' });
  }
}

/**
 * Forgot Password - Recovery flow using Security Answer
 */
async function forgotPassword(req, res) {
  try {
    const { user_id, security_answer, new_password, confirm_password } = req.body;

    if (!user_id || !security_answer || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide User ID, Security Answer, and New Password.'
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.'
      });
    }

    if (new_password.length < 6 || !/(?=.*[a-zA-Z])(?=.*[0-9])/.test(new_password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters and contain both letters and numbers.'
      });
    }

    const student = await db.get(
      'SELECT id, user_id, security_answer_hash FROM students WHERE user_id = ?',
      [user_id.trim().toLowerCase()]
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'No student found with that User ID.'
      });
    }

    // Verify security answer
    const answerMatch = await bcrypt.compare(
      security_answer.trim().toLowerCase(),
      student.security_answer_hash || ''
    );

    if (!answerMatch) {
      return res.status(401).json({
        success: false,
        message: 'Security recovery answer is incorrect.'
      });
    }

    // Hash and update new password
    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(new_password, salt);

    await db.run(
      'UPDATE students SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newHash, student.id]
    );

    return res.json({
      success: true,
      message: 'Password reset successfully! You can now log in with your new password.'
    });
  } catch (error) {
    console.error('Password reset error:', error);
    return res.status(500).json({
      success: false,
      message: 'Password reset failed. Please try again.'
    });
  }
}

/**
 * Admin Login - Completely separate credentials and JWT token
 */
async function adminLogin(req, res) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Admin username and password are required.'
      });
    }

    const admin = await db.get(
      'SELECT * FROM administrators WHERE username = ? OR email = ?',
      [username.trim(), username.trim().toLowerCase()]
    );

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.'
      });
    }

    if (!admin.is_active) {
      return res.status(403).json({
        success: false,
        message: 'This admin account has been disabled.'
      });
    }

    // Verify password (supports bcrypt hash and plain-text fallback with auto-upgrade)
    let isMatch = false;
    const storedHash = admin.password_hash || '';
    if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$')) {
      try {
        isMatch = await bcrypt.compare(password, storedHash);
      } catch (e) {
        isMatch = false;
      }
    } else {
      // Fallback: If manually typed in Supabase Table Editor
      isMatch = (password === storedHash);
      if (isMatch) {
        try {
          const salt = await bcrypt.genSalt(10);
          const upgradedHash = await bcrypt.hash(password, salt);
          await db.run('UPDATE administrators SET password_hash = ? WHERE id = ?', [upgradedHash, admin.id]);
        } catch (upgradeErr) {
          console.warn('Auto-upgrade password hash notice:', upgradeErr.message);
        }
      }
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.'
      });
    }

    // Update last login
    await db.run(
      'UPDATE administrators SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?',
      [admin.id]
    );

    // Issue distinct Admin JWT Token
    const token = jwt.sign(
      {
        id: admin.id,
        username: admin.username,
        role: admin.role
      },
      environment.jwtAdminSecret,
      { expiresIn: environment.jwtAdminExpiresIn }
    );

    return res.json({
      success: true,
      message: 'Admin authentication granted.',
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        full_name: admin.full_name,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({
      success: false,
      message: error.message ? `Login error: ${error.message}` : 'Admin login failed.'
    });
  }
}

/**
 * Get Admin Profile
 */
async function getAdminProfile(req, res) {
  return res.json({
    success: true,
    admin: req.admin
  });
}

module.exports = {
  registerStudent,
  loginStudent,
  getStudentProfile,
  forgotPassword,
  adminLogin,
  getAdminProfile
};
