const crypto = require('crypto');
const db = require('../config/db');

/**
 * Anonymously hash IP address for privacy-respecting unique visitor counts
 */
function hashIp(ip) {
  if (!ip) return 'anonymous';
  const salt = 'studyhub_salt_' + new Date().toISOString().slice(0, 7); // Monthly salt
  return crypto.createHash('sha256').update(ip + salt).digest('hex').substring(0, 16);
}

/**
 * Express middleware to record page views
 */
function trackPageView(req, res, next) {
  // Ignore non-GET, range requests, media/PDF streams, metadata polling, and admin endpoints
  const p = req.path || '';
  if (
    req.method !== 'GET' ||
    req.headers.range ||
    p.startsWith('/uploads') ||
    p.startsWith('/favicon') ||
    p.startsWith('/api/health') ||
    p.startsWith('/api/admin') ||
    p.endsWith('/preview') ||
    p.endsWith('/download') ||
    p.endsWith('/subjects') ||
    p.endsWith('/academic-years') ||
    p.endsWith('/stats') ||
    p.includes('.')
  ) {
    return next();
  }

  // Asynchronous tracking - never blocks user request
  setImmediate(async () => {
    try {
      const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      const ipHash = hashIp(clientIp);
      const sessionId = req.headers['x-session-id'] || ipHash;
      const today = new Date().toISOString().slice(0, 10);
      const userAgent = (req.headers['user-agent'] || '').slice(0, 100);

      // Record detailed analytics event
      await db.run(
        `INSERT INTO website_analytics (session_id, user_id, event_type, page_path, ip_hash, device_type)
         VALUES (?, ?, 'page_view', ?, ?, ?)`,
        [sessionId, req.student ? req.student.user_id : null, req.originalUrl || req.path, ipHash, userAgent]
      );

      // Update daily aggregated stats
      const existing = await db.get('SELECT stat_date FROM daily_stats WHERE stat_date = ?', [today]);
      if (existing) {
        await db.run(
          `UPDATE daily_stats 
           SET total_views = total_views + 1,
               updated_at = CURRENT_TIMESTAMP
           WHERE stat_date = ?`,
          [today]
        );
      } else {
        await db.run(
          `INSERT INTO daily_stats (stat_date, unique_visitors, total_logins, total_downloads, total_views, new_registrations)
           VALUES (?, 1, 0, 0, 1, 0)`,
          [today]
        );
      }
    } catch (err) {
      // Non-critical background failure, quietly log
      console.warn('Analytics tracking error:', err.message);
    }
  });

  next();
}

/**
 * Log custom interaction events (login, download, resource_view)
 */
async function recordEvent(eventType, { userId = null, resourceId = null, pagePath = null, req = null }) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    let ipHash = 'internal';
    let sessionId = 'internal';

    if (req) {
      const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      ipHash = hashIp(clientIp);
      sessionId = req.headers['x-session-id'] || ipHash;
    }

    await db.run(
      `INSERT INTO website_analytics (session_id, user_id, event_type, page_path, resource_id, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [sessionId, userId, eventType, pagePath, resourceId, ipHash]
    );

    // Update daily stats counter based on event
    const existing = await db.get('SELECT stat_date FROM daily_stats WHERE stat_date = ?', [today]);
    if (!existing) {
      await db.run(
        `INSERT INTO daily_stats (stat_date, unique_visitors, total_logins, total_downloads, total_views, new_registrations)
         VALUES (?, 1, 0, 0, 0, 0)`,
        [today]
      );
    }

    if (eventType === 'login') {
      await db.run(`UPDATE daily_stats SET total_logins = total_logins + 1 WHERE stat_date = ?`, [today]);
    } else if (eventType === 'pdf_download') {
      await db.run(`UPDATE daily_stats SET total_downloads = total_downloads + 1 WHERE stat_date = ?`, [today]);
    } else if (eventType === 'new_registration') {
      await db.run(`UPDATE daily_stats SET new_registrations = new_registrations + 1 WHERE stat_date = ?`, [today]);
    }
  } catch (err) {
    console.warn(`Failed to record analytics event [${eventType}]:`, err.message);
  }
}

module.exports = {
  trackPageView,
  recordEvent
};
