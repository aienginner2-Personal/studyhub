const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const { validateFeedback } = require('../middleware/validation');

// Submit student feedback (Saves to DB + triggers Google Sheets API sync)
router.post('/', validateFeedback, feedbackController.submitFeedback);

module.exports = router;
