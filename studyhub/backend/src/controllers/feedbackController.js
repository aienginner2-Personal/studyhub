const db = require('../config/db');
const { appendFeedbackToGoogleSheet } = require('../services/googleSheetsService');
const { recordEvent } = require('../middleware/analytics');

/**
 * Handle student feedback submission
 */
async function submitFeedback(req, res) {
  try {
    const {
      student_name,
      registration_number = '',
      email = '',
      category,
      rating,
      message
    } = req.body;

    const feedbackId = 'fb-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    // 1. Save to Database first to ensure no data is ever lost
    await db.run(
      `INSERT INTO feedback (id, student_name, registration_number, email, category, rating, message, synced_to_sheets)
       VALUES (?, ?, ?, ?, ?, ?, ?, FALSE)`,
      [
        feedbackId,
        student_name.trim(),
        registration_number ? registration_number.trim().toUpperCase() : null,
        email ? email.trim() : null,
        category,
        parseInt(rating, 10),
        message.trim()
      ]
    );

    // Retrieve full inserted record
    const savedFeedback = await db.get('SELECT * FROM feedback WHERE id = ?', [feedbackId]);

    // 2. Asynchronously sync to Google Sheets (API v4 or Webhook)
    const sheetResult = await appendFeedbackToGoogleSheet(savedFeedback);

    // Record interaction event
    await recordEvent('feedback_submit', { req });

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your feedback has been submitted successfully and recorded.',
      feedbackId,
      syncedToSheets: sheetResult.success
    });
  } catch (error) {
    console.error('Feedback submission error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record feedback: ' + (error.message || 'Please try again.')
    });
  }
}

module.exports = {
  submitFeedback
};
