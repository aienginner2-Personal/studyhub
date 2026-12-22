const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const { verifyStudentToken, optionalStudentToken } = require('../middleware/auth');

router.get('/available-ids', quizController.getAvailableQuizIds);
router.get('/resources/:resourceId', optionalStudentToken, quizController.getPublicQuizByResource);
router.post('/resources/:resourceId/generate', verifyStudentToken, quizController.studentGenerateQuiz);
router.post('/resources/:resourceId/submit', verifyStudentToken, quizController.submitQuizAttempt);

module.exports = router;
