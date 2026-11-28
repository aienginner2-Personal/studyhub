/**
 * Input Validation Middleware for StudyHub
 */

function validateRegistration(req, res, next) {
  const { full_name, registration_number, user_id, password, confirm_password } = req.body;
  const errors = [];

  if (!full_name || typeof full_name !== 'string' || full_name.trim().length < 2) {
    errors.push('Full name must be at least 2 characters long.');
  }

  if (!registration_number || typeof registration_number !== 'string' || !/^[a-zA-Z0-9_\-\/]{3,30}$/.test(registration_number.trim())) {
    errors.push('Registration number must be 3-30 alphanumeric characters.');
  }

  // User ID requirement: "User ID can contain letters and numbers."
  if (!user_id || typeof user_id !== 'string' || !/^[a-zA-Z0-9_]{3,30}$/.test(user_id.trim())) {
    errors.push('User ID must be 3-30 characters and contain only letters, numbers, and underscores.');
  }

  // Password requirement: "Password can contain letters and numbers, with secure password requirements."
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters long.');
  } else if (!/(?=.*[a-zA-Z])(?=.*[0-9])/.test(password)) {
    errors.push('Password must contain both letters and numbers.');
  }

  if (password !== confirm_password) {
    errors.push('Password and Confirm Password do not match.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors
    });
  }

  next();
}

function validateLogin(req, res, next) {
  const { user_id, password } = req.body;
  if (!user_id || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide both User ID and Password.'
    });
  }
  next();
}

function validateFeedback(req, res, next) {
  const { student_name, category, rating, message } = req.body;
  const errors = [];

  if (!student_name || typeof student_name !== 'string' || student_name.trim().length < 2) {
    errors.push('Name must be at least 2 characters.');
  }

  const validCategories = [
    'Course Content',
    'Website UI/UX',
    'Broken Link/PDF',
    'Resource Request',
    'General Feedback'
  ];

  if (!category || !validCategories.includes(category)) {
    errors.push('Please select a valid feedback category.');
  }

  const numRating = parseInt(rating, 10);
  if (isNaN(numRating) || numRating < 1 || numRating > 5) {
    errors.push('Rating must be an integer between 1 and 5 stars.');
  }

  if (!message || typeof message !== 'string' || message.trim().length < 5) {
    errors.push('Feedback message must be at least 5 characters long.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors
    });
  }

  next();
}

module.exports = {
  validateRegistration,
  validateLogin,
  validateFeedback
};
