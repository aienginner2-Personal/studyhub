const jwt = require('jsonwebtoken');
const environment = require('../config/environment');
const db = require('../config/db');

/**
 * Verify Student JWT token for protected educational resource access & downloads
 */
async function verifyStudentToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in with your Student User ID to access or download study materials.'
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, environment.jwtStudentSecret);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session. Please log in again.'
      });
    }

    // Verify student exists and is active in database
    const student = await db.get(
      'SELECT id, full_name, registration_number, user_id, department, year, account_status FROM students WHERE id = ?',
      [decoded.id]
    );

    if (!student) {
      return res.status(401).json({
        success: false,
        message: 'Student account not found.'
      });
    }

    if (student.account_status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated or suspended by the administrator.'
      });
    }

    req.student = student;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication verification error.'
    });
  }
}

/**
 * Optional Student token - attaches req.student if present, but permits anonymous preview
 */
async function optionalStudentToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, environment.jwtStudentSecret);
        const student = await db.get(
          'SELECT id, full_name, registration_number, user_id, department, year, account_status FROM students WHERE id = ?',
          [decoded.id]
        );
        if (student && student.account_status === 'active') {
          req.student = student;
        }
      } catch (e) {
        // Token invalid, ignore for optional middleware
      }
    }
    next();
  } catch (error) {
    next();
  }
}

/**
 * Verify Administrator JWT token - strictly separated from student auth
 */
async function verifyAdminToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Administrator authorization required.'
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, environment.jwtAdminSecret);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Admin session expired or invalid. Please re-authenticate.'
      });
    }

    const admin = await db.get(
      'SELECT id, username, email, full_name, role, is_active FROM administrators WHERE id = ?',
      [decoded.id]
    );

    if (!admin || !admin.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Admin privileges required or account inactive.'
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    console.error('Admin auth error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal authorization error.'
    });
  }
}

module.exports = {
  verifyStudentToken,
  optionalStudentToken,
  verifyAdminToken
};
