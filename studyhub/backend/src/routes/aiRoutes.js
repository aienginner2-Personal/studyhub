const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { verifyStudentToken, optionalStudentToken } = require('../middleware/auth');

router.get('/status', aiController.getAiStatus);
router.get('/cached-ids', aiController.getCachedSummaryIds);

// Reading a cached summary is instant & free (guests allowed; logged-in students get +5 XP once)
router.get('/resources/:id/summary', optionalStudentToken, aiController.getResourceSummary);

// Generating a brand-new summary requires student login to protect Gemini free-tier quota
router.post('/resources/:id/summary', verifyStudentToken, aiController.generateResourceSummary);

module.exports = router;
