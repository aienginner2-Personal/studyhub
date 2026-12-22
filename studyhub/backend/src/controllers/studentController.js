const db = require('../config/db');
const cacheService = require('../services/cacheService');

let tablesReadyPromise = null;

async function ensureStudentTables() {
  if (tablesReadyPromise) return tablesReadyPromise;

  tablesReadyPromise = (async () => {
    const dbStatus = db.getDatabaseStatus();
    if (dbStatus.activeDatabase === 'postgres' || dbStatus.postgresConfigured) {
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
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_resource_activity (
          id SERIAL PRIMARY KEY,
          student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          resource_id VARCHAR(50) NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          last_action VARCHAR(20) NOT NULL CHECK (last_action IN ('preview', 'download')),
          preview_count INT DEFAULT 0,
          download_count INT DEFAULT 0,
          points_awarded INT DEFAULT 0,
          first_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(student_id, resource_id)
        )
      `);
    } else {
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
      await db.run(`
        CREATE TABLE IF NOT EXISTS student_resource_activity (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          last_action TEXT NOT NULL CHECK (last_action IN ('preview', 'download')),
          preview_count INTEGER DEFAULT 0,
          download_count INTEGER DEFAULT 0,
          points_awarded INTEGER DEFAULT 0,
          first_accessed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_accessed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(student_id, resource_id)
        )
      `);
    }
    await db.run('CREATE INDEX IF NOT EXISTS idx_student_activity_student ON student_resource_activity(student_id, last_accessed_at DESC)');
    await db.run('CREATE INDEX IF NOT EXISTS idx_student_activity_resource ON student_resource_activity(resource_id)');
  })().catch((err) => {
    tablesReadyPromise = null;
    throw err;
  });

  return tablesReadyPromise;
}

const LEVELS = [
  { level: 1, title: 'Fresher Starter', minPoints: 0, nextPoints: 100 },
  { level: 2, title: 'Note Explorer', minPoints: 100, nextPoints: 250 },
  { level: 3, title: 'Exam Challenger', minPoints: 250, nextPoints: 500 },
  { level: 4, title: 'Semester Scholar', minPoints: 500, nextPoints: 1000 },
  { level: 5, title: 'BSACET Topper', minPoints: 1000, nextPoints: 2000 }
];

function getIstDateString(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
}

function computeLevelInfo(points = 0) {
  const pts = Math.max(0, Number(points) || 0);
  let active = LEVELS[0];
  for (const tier of LEVELS) {
    if (pts >= tier.minPoints) {
      active = tier;
    }
  }
  const span = Math.max(1, active.nextPoints - active.minPoints);
  const progressInTier = Math.max(0, pts - active.minPoints);
  const progressPercent = pts >= active.nextPoints
    ? 100
    : Math.min(100, Math.round((progressInTier / span) * 100));

  return {
    level: active.level,
    title: active.title,
    currentPoints: pts,
    minPoints: active.minPoints,
    nextLevelPoints: active.nextPoints,
    pointsToNext: Math.max(0, active.nextPoints - pts),
    progressPercent
  };
}

async function ensureStudentStatsRow(studentId) {
  await ensureStudentTables();

  let stats = await db.get(
    'SELECT * FROM student_study_stats WHERE student_id = ?',
    [studentId]
  );

  if (!stats) {
    const today = getIstDateString(0);
    try {
      await db.run(
        `INSERT INTO student_study_stats (
          student_id, total_study_seconds, today_study_seconds,
          daily_goal_minutes, points, current_streak, last_study_date
        ) VALUES (?, 0, 0, 30, 0, 0, ?)`,
        [studentId, today]
      );
    } catch (insertErr) {
      // Concurrent insert likely succeeded; re-read below
    }
    stats = await db.get(
      'SELECT * FROM student_study_stats WHERE student_id = ?',
      [studentId]
    );
  }

  return stats;
}

/**
 * GET /api/student/dashboard
 * Returns strictly isolated personal metrics, progress bars, and accessed Notes/PYQs for req.student.id
 */
async function getStudentDashboard(req, res) {
  try {
    await ensureStudentTables();
    const studentId = req.student.id;
    const today = getIstDateString(0);
    const yesterday = getIstDateString(-1);

    const [student, statsRow, accessedResources, catalogResources, catalogSubjects, quizAttempts, summaryReadRow] = await Promise.all([
      db.get(
        `SELECT id, full_name, registration_number, user_id, department, year,
                account_status, login_count, last_login_at, created_at
         FROM students WHERE id = ?`,
        [studentId]
      ),
      ensureStudentStatsRow(studentId),
      db.all(
        `SELECT
           a.resource_id,
           a.last_action,
           a.preview_count,
           a.download_count,
           a.points_awarded,
           a.first_accessed_at,
           a.last_accessed_at,
           r.id,
           r.title,
           r.description,
           r.subject_id,
           r.subject_name,
           r.subject_code,
           r.year,
           r.semester,
           r.department,
           r.category,
           r.file_size,
           r.file_path,
           r.exam_year,
           r.exam_type,
           r.unit_number,
           r.badge,
           r.downloads_count,
           r.views_count
         FROM student_resource_activity a
         INNER JOIN resources r ON r.id = a.resource_id
         WHERE a.student_id = ? AND r.is_available = TRUE
         ORDER BY a.last_accessed_at DESC`,
        [studentId]
      ),
      db.all(
        `SELECT id, subject_id, subject_name, subject_code, year, semester, department, category
         FROM resources
         WHERE is_available = TRUE`
      ),
      db.all(
        `SELECT id, name, code, year, semester, department
         FROM subjects
         ORDER BY year ASC, semester ASC, name ASC`
      ),
      db.all(
        `SELECT
           qa.id,
           qa.quiz_id,
           qa.resource_id,
           qa.subject_code,
           qa.subject_name,
           qa.unit_number,
           qa.score,
           qa.total_questions,
           qa.accuracy_percent,
           qa.points_awarded,
           qa.completed_at,
           q.title AS quiz_title,
           r.title AS resource_title,
           r.year,
           r.semester
         FROM student_quiz_attempts qa
         LEFT JOIN resource_quizzes q ON q.id = qa.quiz_id
         LEFT JOIN resources r ON r.id = qa.resource_id
         WHERE qa.student_id = ?
         ORDER BY qa.completed_at DESC`,
        [studentId]
      ).catch(() => []),
      db.get(
        'SELECT COUNT(*) as count FROM student_summary_reads WHERE student_id = ?',
        [studentId]
      ).catch(() => ({ count: 0 }))
    ]);

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const totalStudySeconds = Number(statsRow?.total_study_seconds) || 0;
    const isToday = statsRow?.last_study_date === today;
    const todayStudySeconds = isToday ? (Number(statsRow?.today_study_seconds) || 0) : 0;
    const goalMinutes = Math.max(10, Number(statsRow?.daily_goal_minutes) || 30);
    const points = Number(statsRow?.points) || 0;
    const effectiveStreak = (statsRow?.last_study_date === today || statsRow?.last_study_date === yesterday)
      ? (Number(statsRow?.current_streak) || 0)
      : 0;
    const summariesReadCount = Number(summaryReadRow?.count) || 0;

    // Group quiz attempts by resource/quiz for unit-wise progress cards
    const quizBestMap = new Map();
    for (const att of quizAttempts) {
      const key = att.resource_id || String(att.quiz_id);
      const existing = quizBestMap.get(key);
      if (!existing) {
        quizBestMap.set(key, {
          quiz_id: att.quiz_id,
          resource_id: att.resource_id,
          id: att.resource_id,
          title: att.quiz_title || att.resource_title || 'Unit Quiz',
          resource_title: att.resource_title || att.quiz_title || '',
          subject_code: att.subject_code || '',
          subject_name: att.subject_name || '',
          unit_number: att.unit_number || null,
          year: att.year || student.year,
          semester: att.semester || 1,
          bestScore: Number(att.score) || 0,
          totalQuestions: Number(att.total_questions) || 0,
          bestAccuracy: Number(att.accuracy_percent) || 0,
          totalXpEarned: Number(att.points_awarded) || 0,
          attemptsCount: 1,
          lastAttemptedAt: att.completed_at
        });
      } else {
        existing.attemptsCount += 1;
        existing.totalXpEarned += Number(att.points_awarded) || 0;
        if ((Number(att.score) || 0) > existing.bestScore) {
          existing.bestScore = Number(att.score) || 0;
          existing.totalQuestions = Number(att.total_questions) || existing.totalQuestions;
          existing.bestAccuracy = Number(att.accuracy_percent) || 0;
        }
      }
    }

    const unitQuizBreakdown = Array.from(quizBestMap.values());
    const quizzesCompletedCount = unitQuizBreakdown.length;
    const totalQuizAttempts = quizAttempts.length;
    const bestAccuracyPercent = unitQuizBreakdown.reduce((max, q) => Math.max(max, q.bestAccuracy), 0);
    const avgAccuracyPercent = quizzesCompletedCount > 0
      ? Math.round(unitQuizBreakdown.reduce((sum, q) => sum + q.bestAccuracy, 0) / quizzesCompletedCount)
      : 0;
    const masteredUnitsCount = unitQuizBreakdown.filter((q) => q.bestAccuracy >= 80).length;

    // 6 real Motivational Badges unlocked from student's live Neon stats
    const badges = [
      {
        id: 'first_step',
        title: 'First Step',
        description: 'Open your first PDF note or PYQ',
        icon: 'book',
        unlocked: accessedResources.length >= 1,
        progressText: accessedResources.length >= 1 ? 'Unlocked!' : '0 / 1 PDF'
      },
      {
        id: 'ai_reader',
        title: 'AI Reader',
        description: 'Read your first AI PDF Summary',
        icon: 'sparkles',
        unlocked: summariesReadCount >= 1,
        progressText: summariesReadCount >= 1 ? `${summariesReadCount} read` : '0 / 1 summary'
      },
      {
        id: 'first_quiz',
        title: 'First Quiz',
        description: 'Complete your first Unit Quiz',
        icon: 'trophy',
        unlocked: quizzesCompletedCount >= 1,
        progressText: quizzesCompletedCount >= 1 ? `${quizzesCompletedCount} completed` : '0 / 1 quiz'
      },
      {
        id: 'unit_master',
        title: 'Unit Master',
        description: 'Score 80%+ on any Unit Quiz',
        icon: 'target',
        unlocked: bestAccuracyPercent >= 80,
        progressText: bestAccuracyPercent >= 80 ? `${bestAccuracyPercent}% best!` : `${bestAccuracyPercent}% / 80%`
      },
      {
        id: 'streak_starter',
        title: 'Streak Starter',
        description: 'Study 3+ consecutive days',
        icon: 'flame',
        unlocked: effectiveStreak >= 3,
        progressText: effectiveStreak >= 3 ? `${effectiveStreak} days` : `${effectiveStreak} / 3 days`
      },
      {
        id: 'top_learner',
        title: 'Top Learner',
        description: 'Earn 100+ XP study points',
        icon: 'award',
        unlocked: points >= 100,
        progressText: points >= 100 ? `${points} XP` : `${points} / 100 XP`
      }
    ];
    const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

    // Filter catalog resources matching student's current Year & Department for curriculum progress bars
    const studentDept = student.department || 'both';
    const studentYear = Number(student.year) || 1;
    const streamResources = catalogResources.filter(
      (r) => Number(r.year) === studentYear && (studentDept === 'both' || r.department === 'both' || r.department === studentDept)
    );
    const referenceCatalog = streamResources.length > 0 ? streamResources : catalogResources;

    const accessedIds = new Set(accessedResources.map((r) => r.resource_id));

    const availableNotes = referenceCatalog.filter((r) => r.category !== 'pyq');
    const availablePyqs = referenceCatalog.filter((r) => r.category === 'pyq');

    const accessedNotesInStream = availableNotes.filter((r) => accessedIds.has(r.id)).length;
    const accessedPyqsInStream = availablePyqs.filter((r) => accessedIds.has(r.id)).length;

    const allNotesAccessed = accessedResources.filter((r) => r.category !== 'pyq');
    const allPyqsAccessed = accessedResources.filter((r) => r.category === 'pyq');
    const totalDownloadsByStudent = accessedResources.reduce((acc, r) => acc + (Number(r.download_count) || 0), 0);
    const totalPreviewsByStudent = accessedResources.reduce((acc, r) => acc + (Number(r.preview_count) || 0), 0);

    // Subject-wise progress breakdown (for student's year/branch + any other subject accessed)
    const subjectTotals = new Map();
    for (const r of catalogResources) {
      const key = r.subject_id || `${r.subject_code}-${r.subject_name}`;
      const existing = subjectTotals.get(key) || {
        subject_id: r.subject_id || key,
        subject_name: r.subject_name,
        subject_code: r.subject_code,
        year: r.year,
        semester: r.semester,
        department: r.department,
        totalResources: 0,
        accessedResources: 0,
        notesCount: 0,
        pyqsCount: 0
      };
      existing.totalResources += 1;
      if (accessedIds.has(r.id)) {
        existing.accessedResources += 1;
        if (r.category === 'pyq') existing.pyqsCount += 1;
        else existing.notesCount += 1;
      }
      subjectTotals.set(key, existing);
    }

    // Include subjects matching student's year+branch OR where student has accessed >= 1 file
    const relevantSubjects = Array.from(subjectTotals.values())
      .filter((s) =>
        s.accessedResources > 0 ||
        (Number(s.year) === studentYear && (studentDept === 'both' || s.department === 'both' || s.department === studentDept))
      )
      .map((s) => ({
        ...s,
        percent: s.totalResources > 0 ? Math.min(100, Math.round((s.accessedResources / s.totalResources) * 100)) : 0
      }))
      .sort((a, b) => b.accessedResources - a.accessedResources || a.semester - b.semester)
      .slice(0, 8);

    const dailyGoalSeconds = goalMinutes * 60;
    const dailyGoalPercent = Math.min(100, Math.round((todayStudySeconds / dailyGoalSeconds) * 100));

    return res.json({
      success: true,
      dashboard: {
        student,
        stats: {
          totalStudySeconds,
          todayStudySeconds,
          dailyGoalMinutes: goalMinutes,
          dailyGoalPercent,
          points,
          currentStreak: effectiveStreak,
          totalUniqueAccessed: accessedResources.length,
          notesAccessedCount: allNotesAccessed.length,
          pyqsAccessedCount: allPyqsAccessed.length,
          totalDownloadsByStudent,
          totalPreviewsByStudent,
          totalSubjectsConfigured: catalogSubjects.length,
          summariesReadCount,
          quizzesCompletedCount,
          totalQuizAttempts,
          avgAccuracyPercent,
          bestAccuracyPercent,
          masteredUnitsCount,
          unlockedBadgesCount,
          totalBadgesCount: badges.length
        },
        progress: {
          levelInfo: computeLevelInfo(points),
          dailyGoal: {
            todayMinutes: Math.floor(todayStudySeconds / 60),
            todaySeconds: todayStudySeconds,
            goalMinutes,
            percent: dailyGoalPercent
          },
          notesCoverage: {
            accessed: accessedNotesInStream,
            totalAvailable: availableNotes.length,
            percent: availableNotes.length > 0
              ? Math.min(100, Math.round((accessedNotesInStream / availableNotes.length) * 100))
              : 0,
            scopeLabel: streamResources.length > 0
              ? `Year ${studentYear} (${studentDept === 'aiml' ? 'AI/ML' : 'CSE'})`
              : 'All Years'
          },
          pyqsCoverage: {
            accessed: accessedPyqsInStream,
            totalAvailable: availablePyqs.length,
            percent: availablePyqs.length > 0
              ? Math.min(100, Math.round((accessedPyqsInStream / availablePyqs.length) * 100))
              : 0,
            scopeLabel: streamResources.length > 0
              ? `Year ${studentYear} (${studentDept === 'aiml' ? 'AI/ML' : 'CSE'})`
              : 'All Years'
          },
          subjectBreakdown: relevantSubjects
        },
        badges,
        quizHistory: {
          unitBreakdown: unitQuizBreakdown,
          recentAttempts: quizAttempts.slice(0, 10)
        },
        accessedResources
      }
    });
  } catch (error) {
    console.error('Error loading student dashboard:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load your personal student dashboard.'
    });
  }
}

/**
 * POST /api/student/heartbeat
 * Records verified active study time (max 120s per ping) for the authenticated student
 */
async function recordStudyHeartbeat(req, res) {
  try {
    const studentId = req.student.id;
    const rawSeconds = parseInt(req.body?.seconds, 10);
    const delta = Number.isNaN(rawSeconds) ? 60 : Math.min(120, Math.max(5, rawSeconds));

    const today = getIstDateString(0);
    const yesterday = getIstDateString(-1);
    const stats = await ensureStudentStatsRow(studentId);

    const oldTotal = Number(stats.total_study_seconds) || 0;
    const newTotal = oldTotal + delta;

    let newTodaySeconds = delta;
    let newStreak = 1;

    if (stats.last_study_date === today) {
      newTodaySeconds = (Number(stats.today_study_seconds) || 0) + delta;
      newStreak = Math.max(1, Number(stats.current_streak) || 1);
    } else if (stats.last_study_date === yesterday) {
      newTodaySeconds = delta;
      newStreak = (Number(stats.current_streak) || 0) + 1;
    }

    // Award +2 points for each completed 5-minute (300s) active study block
    const studyBonus = (Math.floor(newTotal / 300) - Math.floor(oldTotal / 300)) * 2;
    const newPoints = (Number(stats.points) || 0) + Math.max(0, studyBonus);

    await db.run(
      `UPDATE student_study_stats
       SET total_study_seconds = ?,
           today_study_seconds = ?,
           points = ?,
           current_streak = ?,
           last_study_date = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE student_id = ?`,
      [newTotal, newTodaySeconds, newPoints, newStreak, today, studentId]
    );

    return res.json({
      success: true,
      totalStudySeconds: newTotal,
      todayStudySeconds: newTodaySeconds,
      points: newPoints,
      pointsAdded: Math.max(0, studyBonus),
      currentStreak: newStreak
    });
  } catch (error) {
    console.error('Error recording study heartbeat:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to sync study timer.'
    });
  }
}

/**
 * POST /api/student/activity
 * Records per-student preview/download of a specific Note/Practical/PYQ
 */
async function recordResourceActivity(req, res) {
  try {
    const studentId = req.student.id;
    const { resource_id, action } = req.body || {};

    if (!resource_id || !['preview', 'download'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Valid resource_id and action (preview or download) are required.'
      });
    }

    const resource = await db.get('SELECT id, title FROM resources WHERE id = ?', [resource_id]);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    const today = getIstDateString(0);
    const yesterday = getIstDateString(-1);
    const stats = await ensureStudentStatsRow(studentId);
    const existing = await db.get(
      'SELECT * FROM student_resource_activity WHERE student_id = ? AND resource_id = ?',
      [studentId, resource_id]
    );

    let pointsAdded = 0;

    if (!existing) {
      pointsAdded = action === 'download' ? 10 : 5;
      try {
        await db.run(
          `INSERT INTO student_resource_activity (
            student_id, resource_id, last_action, preview_count, download_count, points_awarded
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            studentId,
            resource_id,
            action,
            action === 'preview' ? 1 : 0,
            action === 'download' ? 1 : 0,
            pointsAdded
          ]
        );
      } catch (insertErr) {
        // Race condition: row was just inserted concurrently; update instead
        const retryRow = await db.get(
          'SELECT * FROM student_resource_activity WHERE student_id = ? AND resource_id = ?',
          [studentId, resource_id]
        );
        const currentAwarded = Number(retryRow?.points_awarded) || 0;
        pointsAdded = (action === 'download' && currentAwarded < 10) ? (10 - currentAwarded) : 0;
        await db.run(
          `UPDATE student_resource_activity
           SET last_action = ?,
               preview_count = preview_count + ?,
               download_count = download_count + ?,
               points_awarded = points_awarded + ?,
               last_accessed_at = CURRENT_TIMESTAMP
           WHERE student_id = ? AND resource_id = ?`,
          [
            action,
            action === 'preview' ? 1 : 0,
            action === 'download' ? 1 : 0,
            pointsAdded,
            studentId,
            resource_id
          ]
        );
      }
    } else {
      const currentAwarded = Number(existing.points_awarded) || 0;
      if (action === 'download' && currentAwarded < 10) {
        pointsAdded = 10 - currentAwarded;
      }
      await db.run(
        `UPDATE student_resource_activity
         SET last_action = ?,
             preview_count = preview_count + ?,
             download_count = download_count + ?,
             points_awarded = points_awarded + ?,
             last_accessed_at = CURRENT_TIMESTAMP
         WHERE student_id = ? AND resource_id = ?`,
        [
          action,
          action === 'preview' ? 1 : 0,
          action === 'download' ? 1 : 0,
          pointsAdded,
          studentId,
          resource_id
        ]
      );
    }

    // Update student points & touch streak for today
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

    const updatedPoints = (Number(stats.points) || 0) + pointsAdded;
    await db.run(
      `UPDATE student_study_stats
       SET points = ?,
           current_streak = ?,
           today_study_seconds = ?,
           last_study_date = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE student_id = ?`,
      [updatedPoints, newStreak, newTodaySeconds, today, studentId]
    );

    if (action === 'preview') {
      await db.run('UPDATE resources SET views_count = views_count + 1 WHERE id = ?', [resource_id]).catch(() => {});
      cacheService.invalidatePrefix(`resource_meta:${resource_id}`);
    }

    return res.json({
      success: true,
      pointsAdded,
      totalPoints: updatedPoints
    });
  } catch (error) {
    console.error('Error recording student resource activity:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record resource activity.'
    });
  }
}

/**
 * PATCH /api/student/goal
 * Updates student's personal daily study goal (10 - 240 mins)
 */
async function updateStudyGoal(req, res) {
  try {
    const studentId = req.student.id;
    const rawGoal = parseInt(req.body?.daily_goal_minutes, 10);
    if (Number.isNaN(rawGoal) || rawGoal < 10 || rawGoal > 240) {
      return res.status(400).json({
        success: false,
        message: 'Daily goal must be between 10 and 240 minutes.'
      });
    }

    await ensureStudentStatsRow(studentId);
    await db.run(
      `UPDATE student_study_stats
       SET daily_goal_minutes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE student_id = ?`,
      [rawGoal, studentId]
    );

    return res.json({
      success: true,
      dailyGoalMinutes: rawGoal
    });
  } catch (error) {
    console.error('Error updating daily study goal:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update daily goal.'
    });
  }
}

module.exports = {
  getStudentDashboard,
  recordStudyHeartbeat,
  recordResourceActivity,
  updateStudyGoal
};
