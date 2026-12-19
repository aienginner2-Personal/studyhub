const db = require('../config/db');
const geminiService = require('../services/geminiService');

let quizTablesReadyPromise = null;

function getIstDateString(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
}

async function ensureQuizTables() {
  if (quizTablesReadyPromise) return quizTablesReadyPromise;

  quizTablesReadyPromise = (async () => {
    const status = db.getDatabaseStatus();
    if (status.activeDatabase === 'postgres' || status.postgresConfigured) {
      await db.run(`
        CREATE TABLE IF NOT EXISTS resource_quizzes (
          id SERIAL PRIMARY KEY,
          resource_id VARCHAR(50) UNIQUE NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          subject_id VARCHAR(50),
          subject_name VARCHAR(150),
          subject_code VARCHAR(50),
          unit_number INT CHECK (unit_number BETWEEN 1 AND 5),
          questions_json TEXT NOT NULL,
          question_count INT DEFAULT 10,
          model_used VARCHAR(80),
          is_published BOOLEAN DEFAULT TRUE,
          created_by VARCHAR(50),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_quiz_attempts (
          id SERIAL PRIMARY KEY,
          student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          quiz_id INT NOT NULL REFERENCES resource_quizzes(id) ON DELETE CASCADE,
          resource_id VARCHAR(50) NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          subject_code VARCHAR(50),
          subject_name VARCHAR(150),
          unit_number INT,
          score INT NOT NULL,
          total_questions INT NOT NULL,
          accuracy_percent INT NOT NULL,
          answers_json TEXT,
          points_awarded INT DEFAULT 0,
          completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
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
        CREATE TABLE IF NOT EXISTS resource_quizzes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          resource_id TEXT UNIQUE NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          subject_id TEXT,
          subject_name TEXT,
          subject_code TEXT,
          unit_number INTEGER CHECK (unit_number BETWEEN 1 AND 5),
          questions_json TEXT NOT NULL,
          question_count INTEGER DEFAULT 10,
          model_used TEXT,
          is_published INTEGER DEFAULT 1,
          created_by TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_quiz_attempts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          quiz_id INTEGER NOT NULL REFERENCES resource_quizzes(id) ON DELETE CASCADE,
          resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          subject_code TEXT,
          subject_name TEXT,
          unit_number INTEGER,
          score INTEGER NOT NULL,
          total_questions INTEGER NOT NULL,
          accuracy_percent INTEGER NOT NULL,
          answers_json TEXT,
          points_awarded INTEGER DEFAULT 0,
          completed_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
    await db.run('CREATE INDEX IF NOT EXISTS idx_resource_quizzes_resource ON resource_quizzes(resource_id)');
    await db.run('CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student ON student_quiz_attempts(student_id, completed_at DESC)');
  })().catch((err) => {
    quizTablesReadyPromise = null;
    throw err;
  });

  return quizTablesReadyPromise;
}

function parseQuestions(questionsJson) {
  try {
    const arr = JSON.parse(questionsJson || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function sanitizeQuestionsForAdmin(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((q, idx) => {
      const options = Array.isArray(q?.options)
        ? q.options.map((o) => String(o || '').trim()).slice(0, 4)
        : [];
      const correctIndex = Math.min(3, Math.max(0, parseInt(q?.correctIndex, 10) || 0));
      const difficulty = ['Easy', 'Moderate', 'Hard'].includes(q?.difficulty) ? q.difficulty : 'Moderate';
      return {
        id: idx + 1,
        question: String(q?.question || '').trim(),
        options,
        correctIndex,
        explanation: String(q?.explanation || '').trim(),
        difficulty
      };
    })
    .filter((q) => q.question.length > 0 && q.options.length === 4 && q.options.every(Boolean));
}

async function awardQuizPoints(studentId, pointsToAdd) {
  if (!studentId || pointsToAdd <= 0) return;
  const today = getIstDateString(0);
  const yesterday = getIstDateString(-1);

  let stats = await db.get('SELECT * FROM student_study_stats WHERE student_id = ?', [studentId]);
  if (!stats) {
    try {
      await db.run(
        `INSERT INTO student_study_stats (
          student_id, total_study_seconds, today_study_seconds,
          daily_goal_minutes, points, current_streak, last_study_date
        ) VALUES (?, 0, 0, 30, ?, 1, ?)`,
        [studentId, pointsToAdd, today]
      );
    } catch (e) {
      await db.run(
        'UPDATE student_study_stats SET points = points + ?, updated_at = CURRENT_TIMESTAMP WHERE student_id = ?',
        [pointsToAdd, studentId]
      );
    }
    return;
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
     SET points = points + ?,
         current_streak = ?,
         today_study_seconds = ?,
         last_study_date = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE student_id = ?`,
    [pointsToAdd, newStreak, newTodaySeconds, today, studentId]
  );
}

// ==============================================================================
// STUDENT / PUBLIC QUIZ ENDPOINTS
// ==============================================================================

/**
 * GET /api/quizzes/available-ids
 * Returns all published quizzes metadata so ResourcesPage can display "Take Unit Quiz" buttons.
 */
async function getAvailableQuizIds(req, res) {
  try {
    await ensureQuizTables();
    const rows = await db.all(
      `SELECT id, resource_id, title, subject_code, unit_number, question_count, updated_at
       FROM resource_quizzes
       WHERE is_published = TRUE`
    );
    return res.json({
      success: true,
      quizzes: rows
    });
  } catch (err) {
    console.error('Error fetching available quizzes:', err);
    return res.json({ success: true, quizzes: [] });
  }
}

/**
 * GET /api/quizzes/resources/:resourceId
 * Returns quiz questions WITHOUT correctIndex/explanation (anti-cheat until submitted).
 */
async function getPublicQuizByResource(req, res) {
  try {
    await ensureQuizTables();
    const { resourceId } = req.params;

    const quiz = await db.get(
      'SELECT * FROM resource_quizzes WHERE resource_id = ? AND is_published = TRUE',
      [resourceId]
    );
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'No published quiz is available for this PDF yet.'
      });
    }

    const fullQuestions = parseQuestions(quiz.questions_json);
    const safeQuestions = fullQuestions.map((q, idx) => ({
      id: q.id || idx + 1,
      question: q.question,
      options: q.options,
      difficulty: q.difficulty || 'Moderate'
    }));

    let bestAttempt = null;
    if (req.student) {
      bestAttempt = await db.get(
        `SELECT score, total_questions, accuracy_percent, completed_at
         FROM student_quiz_attempts
         WHERE student_id = ? AND resource_id = ?
         ORDER BY score DESC, completed_at DESC
         LIMIT 1`,
        [req.student.id, resourceId]
      );
    }

    return res.json({
      success: true,
      quiz: {
        id: quiz.id,
        resource_id: quiz.resource_id,
        title: quiz.title,
        subject_name: quiz.subject_name,
        subject_code: quiz.subject_code,
        unit_number: quiz.unit_number,
        question_count: safeQuestions.length,
        questions: safeQuestions,
        bestAttempt
      }
    });
  } catch (err) {
    console.error('Error loading quiz:', err);
    return res.status(500).json({ success: false, message: 'Failed to load quiz.' });
  }
}

/**
 * POST /api/quizzes/resources/:resourceId/submit
 * Authenticated: grades answers server-side, saves attempt in DB, awards XP, returns full explanations.
 */
async function submitQuizAttempt(req, res) {
  try {
    await ensureQuizTables();
    const { resourceId } = req.params;
    const studentId = req.student.id;
    const answers = req.body?.answers;

    if (!answers || (typeof answers !== 'object' && !Array.isArray(answers))) {
      return res.status(400).json({ success: false, message: 'Submitted answers are required.' });
    }

    const quiz = await db.get(
      'SELECT * FROM resource_quizzes WHERE resource_id = ? AND is_published = TRUE',
      [resourceId]
    );
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found or unpublished.' });
    }

    const fullQuestions = parseQuestions(quiz.questions_json);
    if (fullQuestions.length === 0) {
      return res.status(400).json({ success: false, message: 'Quiz has no questions.' });
    }

    let score = 0;
    const normalizedAnswers = [];
    const results = fullQuestions.map((q, idx) => {
      const qId = q.id || idx + 1;
      const rawAns = Array.isArray(answers) ? answers[idx] : (answers[String(qId)] ?? answers[idx]);
      const selectedIndex = (rawAns !== undefined && rawAns !== null && rawAns !== '') ? parseInt(rawAns, 10) : -1;
      const isCorrect = selectedIndex === Number(q.correctIndex);
      if (isCorrect) score += 1;
      normalizedAnswers.push(selectedIndex);
      return {
        id: qId,
        question: q.question,
        options: q.options,
        selectedIndex,
        correctIndex: Number(q.correctIndex),
        isCorrect,
        explanation: q.explanation || '',
        difficulty: q.difficulty || 'Moderate'
      };
    });

    const totalQuestions = fullQuestions.length;
    const accuracyPercent = Math.round((score / totalQuestions) * 100);

    // XP formula: +20 completion + +2 per right answer on FIRST attempt;
    // on retakes, award only +2 * (newScore - bestPrevScore) if student improved!
    const prevBest = await db.get(
      'SELECT MAX(score) as best_score, COUNT(*) as attempt_count FROM student_quiz_attempts WHERE student_id = ? AND quiz_id = ?',
      [studentId, quiz.id]
    );
    const attemptCount = Number(prevBest?.attempt_count) || 0;
    const bestPrevScore = Number(prevBest?.best_score) || 0;

    let pointsAdded = 0;
    if (attemptCount === 0) {
      pointsAdded = 20 + score * 2;
    } else if (score > bestPrevScore) {
      pointsAdded = (score - bestPrevScore) * 2;
    }

    await db.run(
      `INSERT INTO student_quiz_attempts (
        student_id, quiz_id, resource_id, subject_code, subject_name,
        unit_number, score, total_questions, accuracy_percent, answers_json, points_awarded
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        quiz.id,
        quiz.resource_id,
        quiz.subject_code,
        quiz.subject_name,
        quiz.unit_number,
        score,
        totalQuestions,
        accuracyPercent,
        JSON.stringify(normalizedAnswers),
        pointsAdded
      ]
    );

    if (pointsAdded > 0) {
      await awardQuizPoints(studentId, pointsAdded);
    }

    return res.json({
      success: true,
      result: {
        quizId: quiz.id,
        resourceId: quiz.resource_id,
        title: quiz.title,
        score,
        totalQuestions,
        accuracyPercent,
        pointsAdded,
        isFirstAttempt: attemptCount === 0,
        questions: results
      }
    });
  } catch (err) {
    console.error('Error submitting quiz:', err);
    return res.status(500).json({ success: false, message: 'Failed to submit quiz.' });
  }
}

// ==============================================================================
// ADMIN QUIZ MANAGEMENT & AI GENERATION ENDPOINTS
// ==============================================================================

/**
 * GET /api/admin/quizzes
 */
async function adminListQuizzes(req, res) {
  try {
    await ensureQuizTables();
    const quizzes = await db.all(
      `SELECT id, resource_id, title, subject_code, subject_name, unit_number,
              question_count, model_used, is_published, created_by, created_at, updated_at
       FROM resource_quizzes
       ORDER BY updated_at DESC`
    );
    return res.json({ success: true, quizzes });
  } catch (err) {
    console.error('Error listing quizzes:', err);
    return res.status(500).json({ success: false, message: 'Failed to load quizzes.' });
  }
}

/**
 * GET /api/admin/quizzes/resources/:resourceId
 * Returns full quiz with answers & explanations for Admin review/editing.
 */
async function adminGetQuizByResource(req, res) {
  try {
    await ensureQuizTables();
    const { resourceId } = req.params;
    const quiz = await db.get('SELECT * FROM resource_quizzes WHERE resource_id = ?', [resourceId]);
    if (!quiz) {
      return res.json({ success: true, quiz: null });
    }
    return res.json({
      success: true,
      quiz: {
        ...quiz,
        questions: parseQuestions(quiz.questions_json)
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load quiz details.' });
  }
}

/**
 * POST /api/admin/quizzes/resources/:resourceId/generate
 * Generates 10-15 MCQs from PDF using Gemini AI and saves to resource_quizzes.
 */
async function adminGenerateQuiz(req, res) {
  try {
    await ensureQuizTables();
    const { resourceId } = req.params;
    const questionCount = Math.min(15, Math.max(5, parseInt(req.body?.questionCount, 10) || 10));

    const resource = await db.get('SELECT * FROM resources WHERE id = ?', [resourceId]);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'PDF resource not found.' });
    }

    if (!geminiService.isAiConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'GEMINI_API_KEY is not configured on Render.'
      });
    }

    const { quiz: generated, modelUsed } = await geminiService.generateQuizFromPdfResource(resource, questionCount);
    const existing = await db.get('SELECT id FROM resource_quizzes WHERE resource_id = ?', [resourceId]);

    if (existing) {
      await db.run(
        `UPDATE resource_quizzes
         SET title = ?,
             subject_id = ?,
             subject_name = ?,
             subject_code = ?,
             unit_number = ?,
             questions_json = ?,
             question_count = ?,
             model_used = ?,
             is_published = TRUE,
             created_by = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE resource_id = ?`,
        [
          generated.title,
          resource.subject_id,
          resource.subject_name,
          resource.subject_code,
          resource.unit_number || null,
          JSON.stringify(generated.questions),
          generated.questions.length,
          modelUsed,
          req.admin.username,
          resourceId
        ]
      );
    } else {
      await db.run(
        `INSERT INTO resource_quizzes (
          resource_id, title, subject_id, subject_name, subject_code, unit_number,
          questions_json, question_count, model_used, is_published, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?)`,
        [
          resourceId,
          generated.title,
          resource.subject_id,
          resource.subject_name,
          resource.subject_code,
          resource.unit_number || null,
          JSON.stringify(generated.questions),
          generated.questions.length,
          modelUsed,
          req.admin.username
        ]
      );
    }

    const saved = await db.get('SELECT * FROM resource_quizzes WHERE resource_id = ?', [resourceId]);
    return res.status(existing ? 200 : 201).json({
      success: true,
      message: `Generated ${generated.questions.length} MCQs using ${modelUsed}!`,
      quiz: {
        ...saved,
        questions: parseQuestions(saved.questions_json)
      }
    });
  } catch (err) {
    console.error('Admin quiz generation error:', err.message);
    const status = err.status || (err.code === 'AI_NOT_CONFIGURED' ? 503 : err.code === 'AI_QUOTA_BUSY' ? 429 : 500);
    return res.status(status).json({
      success: false,
      message: err.message || 'Failed to generate AI quiz.'
    });
  }
}

/**
 * PUT /api/admin/quizzes/resources/:resourceId
 * Saves admin edits (question text, options, correct answer, explanation, publish toggle).
 */
async function adminUpdateQuiz(req, res) {
  try {
    await ensureQuizTables();
    const { resourceId } = req.params;
    const { title, questions, is_published, unit_number } = req.body || {};

    const existing = await db.get('SELECT * FROM resource_quizzes WHERE resource_id = ?', [resourceId]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    const cleanQuestions = questions !== undefined
      ? sanitizeQuestionsForAdmin(questions)
      : parseQuestions(existing.questions_json);

    if (cleanQuestions.length === 0) {
      return res.status(400).json({ success: false, message: 'Quiz must contain at least 1 valid question with 4 options.' });
    }

    const nextUnit = unit_number !== undefined
      ? (unit_number ? parseInt(unit_number, 10) : null)
      : existing.unit_number;

    await db.run(
      `UPDATE resource_quizzes
       SET title = ?,
           questions_json = ?,
           question_count = ?,
           is_published = ?,
           unit_number = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE resource_id = ?`,
      [
        title ? title.trim() : existing.title,
        JSON.stringify(cleanQuestions),
        cleanQuestions.length,
        is_published !== undefined ? Boolean(is_published) : existing.is_published,
        nextUnit,
        resourceId
      ]
    );

    const updated = await db.get('SELECT * FROM resource_quizzes WHERE resource_id = ?', [resourceId]);
    return res.json({
      success: true,
      message: 'Quiz saved successfully!',
      quiz: {
        ...updated,
        questions: parseQuestions(updated.questions_json)
      }
    });
  } catch (err) {
    console.error('Admin quiz update error:', err);
    return res.status(500).json({ success: false, message: 'Failed to save quiz changes.' });
  }
}

/**
 * DELETE /api/admin/quizzes/resources/:resourceId
 */
async function adminDeleteQuiz(req, res) {
  try {
    await ensureQuizTables();
    const { resourceId } = req.params;
    await db.run('DELETE FROM resource_quizzes WHERE resource_id = ?', [resourceId]);
    return res.json({ success: true, message: 'Quiz deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete quiz.' });
  }
}

module.exports = {
  getAvailableQuizIds,
  getPublicQuizByResource,
  submitQuizAttempt,
  adminListQuizzes,
  adminGetQuizByResource,
  adminGenerateQuiz,
  adminUpdateQuiz,
  adminDeleteQuiz
};
