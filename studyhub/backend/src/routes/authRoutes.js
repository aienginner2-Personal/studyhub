const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateRegistration, validateLogin } = require('../middleware/validation');
const { verifyStudentToken, verifyAdminToken } = require('../middleware/auth');

// Student Auth Routes
router.post('/register', validateRegistration, authController.registerStudent);
router.post('/login', validateLogin, authController.loginStudent);
router.get('/profile', verifyStudentToken, authController.getStudentProfile);
router.post('/forgot-password', authController.forgotPassword);

// Dedicated Admin Auth Routes (Completely separate credentials & JWT)
router.post('/admin/login', authController.adminLogin);
router.get('/admin/profile', verifyAdminToken, authController.getAdminProfile);

module.exports = router;
