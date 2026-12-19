const db = require('../config/db');
const environment = require('../config/environment');
const geminiService = require('../services/geminiService');

// Deduplicates concurrent Gemini calls when multiple students click AI Summary on the same PDF
const inFlightSummaries = new Map();

// Light per-student generation throttle (avoids campus Wi-Fi IP conflicts while preventing abuse)
const studentGenTimestamps = new Map();
const MAX_GENS_PER_WINDOW = 6;
const GEN_WINDOW_MS = 5 * 60 * 1000;

let aiTablesReadyPromise = null;

function getIstDateString(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
}

async function ensureAiTables() {
  if (aiTablesReadyPromise) return aiTablesReadyPromise;

  aiTablesReadyPromise = (async () => {
    const status = db.getDatabaseStatus();
    if (status.activeDatabase === 'postgres' || status.postgresConfigured) {
      await db.run(`
        CREATE TABLE IF NOT EXISTS resource_summaries (
          resource_id VARCHAR(50) PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE,
          title VARCHAR(255),
          tldr TEXT,
          summary_json TEXT NOT NULL,
          model_used VARCHAR(80),
          language VARCHAR(20) DEFAULT 'en',
          generated_by_user_id VARCHAR(50),
          read_count INT DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_summary_reads (
          id SERIAL PRIMARY KEY,
          student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          resource_id VARCHAR(50) NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          points_awarded INT DEFAULT 5,
          read_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(student_id, resource_id)
        )
      `);
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_study_stats (
          student_id INT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
          total_study_seconds INT DEFAULT 0,
          today_study_seconds INT DEFAULT 0,
          daily_goal_minutes INT DEFAULT 30,
          points INT DEFAULT 0,
          current_streak INT DEFAULT 0,
          last_study_date VARCHAR(10),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } else {
      await db.run(`
        CREATE TABLE IF NOT EXISTS resource_summaries (
          resource_id TEXT PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE,
          title TEXT,
          tldr TEXT,
          summary_json TEXT NOT NULL,
          model_used TEXT,
          language TEXT DEFAULT 'en',
          generated_by_user_id TEXT,
          read_count INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_summary_reads (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          points_awarded INTEGER DEFAULT 5,
          read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(student_id, resource_id)
        )
      `);
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_study_stats (
          student_id INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
          total_study_seconds INTEGER DEFAULT 0,
          today_study_seconds INTEGER DEFAULT 0,
          daily_goal_minutes INTEGER DEFAULT 30,
          points INTEGER DEFAULT 0,
          current_streak INTEGER DEFAULT 0,
          last_study_date TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
    }
    await db.run('CREATE INDEX IF NOT EXISTS idx_student_summary_reads_student ON student_summary_reads(student_id)');
  })().catch((err) => {
    aiTablesReadyPromise = null;
    throw err;
  });

  return aiTablesReadyPromise;
}

function checkStudentRateLimit(studentId) {
  const now = Date.now();
  const list = (studentGenTimestamps.get(studentId) || []).filter((ts) => now - ts < GEN_WINDOW_MS);
  if (list.length >= MAX_GENS_PER_WINDOW) {
    studentGenTimestamps.set(studentId, list);
    return false;
  }
  list.push(now);
  studentGenTimestamps.set(studentId, list);
  return true;
}

async function awardSummaryReadPoints(studentId, resourceId) {
  if (!studentId) return 0;
  try {
    const already = await db.get(
      'SELECT id FROM student_summary_reads WHERE student_id = ? AND resource_id = ?',
      [studentId, resourceId]
    );
    if (already) return 0;

    await db.run(
      'INSERT INTO student_summary_reads (student_id, resource_id, points_awarded) VALUES (?, ?, 5)',
      [studentId, resourceId]
    );

    const today = getIstDateString(0);
    const yesterday = getIstDateString(-1);
    let stats = await db.get('SELECT * FROM student_study_stats WHERE student_id = ?', [studentId]);
    if (!stats) {
      try {
        await db.run(
          `INSERT INTO student_study_stats (
            student_id, total_study_seconds, today_study_seconds,
            daily_goal_minutes, points, current_streak, last_study_date
          ) VALUES (?, 0, 0, 30, 5, 1, ?)`,
          [studentId, today]
        );
      } catch (e) {
        await db.run('UPDATE student_study_stats SET points = points + 5, updated_at = CURRENT_TIMESTAMP WHERE student_id = ?', [studentId]);
      }
      return 5;
    }

    let newStreak = Number(stats.current_streak) || 0;
    let newTodaySeconds = Number(stats.today_study_seconds) || 0;
    if (stats.last_study_date === today) {
      newStreak = Math.max(1, newStreak);
    } else if (stats.last_study_date === yesterday) {
      newStreak += 1;
      newTodaySeconds = 0;
    } else {
      newStreak = 1;
      newTodaySeconds = 0;
    }

    await db.run(
      `UPDATE student_study_stats
       SET points = points + 5,
           current_streak = ?,
           today_study_seconds = ?,
           last_study_date = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE student_id = ?`,
      [newStreak, newTodaySeconds, today, studentId]
    );

    return 5;
  } catch (err) {
    // Likely duplicate insert race on UNIQUE(student_id, resource_id)
    return 0;
  }
}

function formatSummaryResponse(row) {
  let content = {};
  try {
    content = JSON.parse(row.summary_json || '{}');
  } catch (e) {
    content = { tldr: row.tldr || '', keyConcepts: [], importantFormulas: [], examPoints: [], revisionChecklist: [] };
  }
  return {
    resourceId: row.resource_id,
    title: row.title,
    modelUsed: row.model_used,
    readCount: Number(row.read_count) || 0,
    createdAt: row.created_at,
    ...content
  };
}

/**
 * GET /api/ai/status
 */
async function getAiStatus(req, res) {
  return res.json({
    success: true,
    configured: geminiService.isAiConfigured(),
    model: environment.geminiModel
  });
}

/**
 * GET /api/ai/cached-ids
 * Lightweight list of resource_ids that already have cached AI summaries in Neon
 */
async function getCachedSummaryIds(req, res) {
  try {
    await ensureAiTables();
    const rows = await db.all('SELECT resource_id FROM resource_summaries');
    return res.json({
      success: true,
      ids: rows.map((r) => r.resource_id)
    });
  } catch (err) {
    return res.json({ success: true, ids: [] });
  }
}

/**
 * GET /api/ai/resources/:id/summary
 * Returns cached summary instantly (even for guests — zero API cost!).
 * Awards +5 XP once to logged-in students reading a summary.
 */
async function getResourceSummary(req, res) {
  try {
    await ensureAiTables();
    const { id } = req.params;
    const row = await db.get('SELECT * FROM resource_summaries WHERE resource_id = ?', [id]);

    if (!row) {
      return res.json({
        success: true,
        cached: false,
        aiConfigured: geminiService.isAiConfigured(),
        summary: null
      });
    }

    await db.run('UPDATE resource_summaries SET read_count = read_count + 1 WHERE resource_id = ?', [id]).catch(() => {});
    const pointsAdded = req.student ? await awardSummaryReadPoints(req.student.id, id) : 0;

    return res.json({
      success: true,
      cached: true,
      aiConfigured: geminiService.isAiConfigured(),
      pointsAdded,
      summary: formatSummaryResponse({ ...row, read_count: (Number(row.read_count) || 0) + 1 })
    });
  } catch (err) {
    console.error('Error fetching cached AI summary:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve AI summary.'
    });
  }
}

/**
 * POST /api/ai/resources/:id/summary
 * Authenticated route: returns cached summary OR generates ONCE with Gemini AI and caches forever in DB.
 */
async function generateResourceSummary(req, res) {
  try {
    await ensureAiTables();
    const { id } = req.params;
    const studentId = req.student.id;

    // 1. Check DB cache first (free & instant!)
    const existing = await db.get('SELECT * FROM resource_summaries WHERE resource_id = ?', [id]);
    if (existing) {
      await db.run('UPDATE resource_summaries SET read_count = read_count + 1 WHERE resource_id = ?', [id]).catch(() => {});
      const pointsAdded = await awardSummaryReadPoints(studentId, id);
      return res.json({
        success: true,
        cached: true,
        pointsAdded,
        summary: formatSummaryResponse({ ...existing, read_count: (Number(existing.read_count) || 0) + 1 })
      });
    }

    // 2. Verify Gemini API key exists before doing heavy PDF fetch
    if (!geminiService.isAiConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'AI_NOT_CONFIGURED',
        message: 'AI Summarizer setup pending: Administrator needs to add GEMINI_API_KEY in Render Environment Variables.'
      });
    }

    // 3. Check resource exists
    const resource = await db.get('SELECT * FROM resources WHERE id = ? AND is_available = TRUE', [id]);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'PDF resource not found.' });
    }

    // 4. Rate limit per student ONLY when hitting Gemini API (never blocks cached summaries)
    if (!inFlightSummaries.has(id) && !checkStudentRateLimit(studentId)) {
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        message: 'You have generated several new summaries recently. Please wait a couple of minutes before generating another.'
      });
    }

    // 5. Deduplicate concurrent generation calls for the same PDF
    let genPromise = inFlightSummaries.get(id);
    if (!genPromise) {
      genPromise = (async () => {
        const { summary, modelUsed } = await geminiService.summarizePdfResource(resource);
        try {
          await db.run(
            `INSERT INTO resource_summaries (
              resource_id, title, tldr, summary_json, model_used, language, generated_by_user_id, read_count
            ) VALUES (?, ?, ?, ?, ?, 'en', ?, 1)`,
            [id, resource.title, summary.tldr, JSON.stringify(summary), modelUsed, req.student.user_id]
          );
        } catch (insertErr) {
          // Concurrent insert succeeded; keep going and read saved row
        }
        return db.get('SELECT * FROM resource_summaries WHERE resource_id = ?', [id]);
      })();
      inFlightSummaries.set(id, genPromise);
    }

    let savedRow;
    try {
      savedRow = await genPromise;
    } finally {
      inFlightSummaries.delete(id);
    }

    if (!savedRow) {
      throw new Error('Could not save generated summary.');
    }

    const pointsAdded = await awardSummaryReadPoints(studentId, id);

    return res.status(201).json({
      success: true,
      cached: false,
      pointsAdded,
      summary: formatSummaryResponse(savedRow)
    });
  } catch (err) {
    console.error('Error generating AI summary:', err.message);
    const status = err.status || (err.code === 'AI_NOT_CONFIGURED' ? 503 : err.code === 'PDF_TOO_LARGE' ? 413 : err.code === 'AI_QUOTA_BUSY' ? 429 : 500);
    return res.status(status).json({
      success: false,
      code: err.code || 'AI_ERROR',
      message: err.message || 'Failed to generate AI summary. Please try again.'
    });
  }
}

module.exports = {
  getAiStatus,
  getCachedSummaryIds,
  getResourceSummary,
  generateResourceSummary
};
