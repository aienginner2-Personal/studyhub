const environment = require('../config/environment');
const db = require('../config/db');

/**
 * Append feedback to Google Sheets
 * Supports two rock-solid enterprise modes:
 * Mode 1: Official Google Sheets API v4 (Service Account)
 * Mode 2: Google Apps Script Webhook
 */
async function appendFeedbackToGoogleSheet(feedback) {
  const {
    id,
    student_name,
    registration_number,
    email,
    category,
    rating,
    message,
    created_at
  } = feedback;

  const rowData = [
    new Date(created_at || Date.now()).toLocaleString(),
    student_name || 'Anonymous Student',
    registration_number || 'N/A',
    email || 'N/A',
    category,
    `${rating} / 5`,
    message
  ];

  // Mode 1: Google Cloud Service Account with Google Sheets API v4
  if (
    environment.googleServiceAccountEmail &&
    environment.googlePrivateKey &&
    environment.googleSheetId
  ) {
    try {
      // Dynamic require so missing optional packages don't crash the server
      const { google } = require('googleapis');
      const auth = new google.auth.JWT({
        email: environment.googleServiceAccountEmail,
        key: environment.googlePrivateKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });

      const sheets = google.sheets({ version: 'v4', auth });
      const response = await sheets.spreadsheets.values.append({
        spreadsheetId: environment.googleSheetId,
        range: environment.googleSheetRange,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [rowData]
        }
      });

      // Update DB record as synced
      await db.run(
        `UPDATE feedback 
         SET synced_to_sheets = TRUE, sheets_synced_at = CURRENT_TIMESTAMP, sync_error = NULL 
         WHERE id = ?`,
        [id]
      );

      console.log(` Feedback ${id} synced to Google Sheets via API v4.`);
      return { success: true, method: 'google_api_v4', response: response.data };
    } catch (apiError) {
      console.warn(`⚠️ Google Sheets API v4 error for feedback ${id}:`, apiError.message);
      await db.run(
        `UPDATE feedback SET sync_error = ? WHERE id = ?`,
        [`Google API Error: ${apiError.message}`, id]
      );
      // Fall through to try Webhook if available
    }
  }

  // Mode 2: Google Apps Script Webhook
  if (environment.googleAppsScriptUrl) {
    try {
      const response = await fetch(environment.googleAppsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          timestamp: new Date().toISOString(),
          name: student_name,
          registrationNumber: registration_number || '',
          email: email || '',
          category,
          rating,
          message
        })
      });

      if (response.ok) {
        await db.run(
          `UPDATE feedback 
           SET synced_to_sheets = TRUE, sheets_synced_at = CURRENT_TIMESTAMP, sync_error = NULL 
           WHERE id = ?`,
          [id]
        );
        console.log(` Feedback ${id} synced to Google Sheets via Webhook.`);
        return { success: true, method: 'apps_script_webhook' };
      } else {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
    } catch (webhookError) {
      console.warn(`⚠️ Google Apps Script Webhook error for feedback ${id}:`, webhookError.message);
      await db.run(
        `UPDATE feedback SET sync_error = ? WHERE id = ?`,
        [`Webhook Error: ${webhookError.message}`, id]
      );
      return { success: false, error: webhookError.message };
    }
  }

  // If no credentials configured yet, mark state clearly in DB without crashing
  const note = 'Google Sheets credentials not yet configured in .env (Submission safely stored in database).';
  await db.run(
    `UPDATE feedback SET sync_error = ? WHERE id = ?`,
    [note, id]
  );
  return { success: false, error: note };
}

/**
 * Synchronize any pending unsynced feedback records
 */
async function syncAllPendingFeedback() {
  const pending = await db.all('SELECT * FROM feedback WHERE synced_to_sheets = FALSE ORDER BY created_at ASC LIMIT 50');
  let syncedCount = 0;
  for (const item of pending) {
    const res = await appendFeedbackToGoogleSheet(item);
    if (res.success) syncedCount++;
  }
  return { total: pending.length, synced: syncedCount };
}

module.exports = {
  appendFeedbackToGoogleSheet,
  syncAllPendingFeedback
};
