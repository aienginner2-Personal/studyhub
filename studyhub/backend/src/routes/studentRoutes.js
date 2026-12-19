const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { verifyStudentToken } = require('../middleware/auth');

// All student dashboard & study tracker routes require a valid Student JWT
router.use(verifyStudentToken);

router.get('/dashboard', studentController.getStudentDashboard);
router.post('/heartbeat', studentController.recordStudyHeartbeat);
router.post('/activity', studentController.recordResourceActivity);
router.patch('/goal', studentController.updateStudyGoal);

module.exports = router;
