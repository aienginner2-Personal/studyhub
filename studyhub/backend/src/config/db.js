const fs = require('fs');
const path = require('path');
const environment = require('./environment');

let db = null;
let pgPool = null;
let lastPgError = null;
let postgresInitialized = false;
let pgConnectPromise = null;

function sanitizePgUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let cleaned = rawUrl.trim();
  // Handle accidental copy of Neon's CLI command: psql 'postgresql://...'
  if (/^psql\s+/i.test(cleaned)) {
    cleaned = cleaned.replace(/^psql\s+/i, '').trim();
  }
  // Strip surrounding single or double quotes
  if ((cleaned.startsWith("'") && cleaned.endsWith("'")) || (cleaned.startsWith('"') && cleaned.endsWith('"'))) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  // Remove channel_binding=require if present to prevent Node pg SCRAM-PLUS errors on some builds
  try {
    const u = new URL(cleaned);
    if (u.searchParams.has('channel_binding')) {
      u.searchParams.delete('channel_binding');
      cleaned = u.toString();
    }
  } catch (e) {}
  return cleaned;
}

function maskUrlSecrets(text) {
  if (!text) return '';
  return String(text).replace(/(postgres(?:ql)?:\/\/)([^:@\s]+):([^@\s]+)@/gi, '$1***:***@');
}

function isPostgresConfigured() {
  const cleanUrl = sanitizePgUrl(environment.databaseUrl);
  return Boolean(cleanUrl && (environment.dbType === 'postgres' || cleanUrl.startsWith('postgres')));
}

// Initial academic years definition
const defaultYears = [
  [1, '1st Year', 'Semester 1 & 2', 'Foundations of engineering, mathematics, problem solving, and basic science.'],
  [2, '2nd Year', 'Semester 3 & 4', 'Core data structures, algorithms, discrete mathematics, and OOP.'],
  [3, '3rd Year', 'Semester 5 & 6', 'Operating systems, computer networks, machine learning, and DBMS.'],
  [4, '4th Year', 'Semester 7 & 8', 'Advanced electives, AI/ML deep learning, cloud architectures, and capstone.']
];

// Initial standard engineering curriculum subjects
const defaultSubjects = [
  // Year 1
  ['math-1', 'Engineering Mathematics I', 'BAS103', 1, 1, 'both', 'Calculus, linear algebra, and vector spaces'],
  ['phy-1', 'Engineering Physics', 'BAS101', 1, 1, 'both', 'Quantum mechanics, electromagnetism, and optics'],
  ['pps-1', 'Programming for Problem Solving', 'BCS101', 1, 1, 'both', 'C programming, control flow, functions, arrays, pointers'],
  ['bee-1', 'Basic Electrical Engineering', 'BEE101', 1, 1, 'both', 'DC/AC circuits, transformers, and electrical machines'],
  ['math-2', 'Engineering Mathematics II', 'BAS203', 1, 2, 'both', 'Differential equations, complex variables, and Fourier series'],
  ['chem-2', 'Engineering Chemistry', 'BAS202', 1, 2, 'both', 'Atomic structure, polymers, spectroscopy, and electrochemistry'],
  // Year 2
  ['ds-3', 'Data Structures & Algorithms', 'BCS301', 2, 3, 'both', 'Arrays, linked lists, stacks, queues, trees, and graphs'],
  ['coa-3', 'Computer Organization & Architecture', 'BCS302', 2, 3, 'both', 'Instruction cycle, ALU, memory hierarchy, pipelining'],
  ['dm-3', 'Discrete Mathematics', 'BCS303', 2, 3, 'both', 'Set theory, graph theory, propositional logic, and combinatorics'],
  ['os-4', 'Operating Systems', 'BCS401', 2, 4, 'both', 'Process management, concurrency, virtual memory, file systems'],
  ['tafl-4', 'Theory of Automata & Formal Languages', 'BCS402', 2, 4, 'both', 'DFA, NFA, context-free grammars, Turing machines'],
  ['oops-4', 'Object-Oriented Programming (Java)', 'BCS403', 2, 4, 'both', 'Inheritance, polymorphism, interfaces, multithreading, and collections'],
  // Year 3
  ['dbms-5', 'Database Management Systems', 'BCS501', 3, 5, 'both', 'Relational model, SQL, normalization, transactions, concurrency control'],
  ['daa-5', 'Design & Analysis of Algorithms', 'BCS502', 3, 5, 'both', 'Divide and conquer, greedy, dynamic programming, NP-completeness'],
  ['cn-6', 'Computer Networks', 'BCS601', 3, 6, 'both', 'OSI/TCP-IP models, routing protocols, TCP/UDP, socket programming'],
  ['ml-6', 'Machine Learning', 'BAI601', 3, 6, 'aiml', 'Supervised/unsupervised learning, SVM, trees, neural network basics'],
  ['se-6', 'Software Engineering', 'BCS602', 3, 6, 'cse', 'SDLC models, Agile/Scrum, requirement engineering, testing'],
  // Year 4
  ['dl-7', 'Deep Learning & Neural Networks', 'BAI701', 4, 7, 'aiml', 'CNNs, RNNs, Transformers, GANs, and PyTorch frameworks'],
  ['cc-7', 'Cloud Computing', 'BCS701', 4, 7, 'cse', 'Virtualization, AWS/GCP, containers, microservices architectures'],
  ['cns-8', 'Cryptography & Network Security', 'BCS801', 4, 8, 'both', 'Symmetric/asymmetric encryption, hashing, SSL/TLS, blockchain']
];

/**
 * Automatically resolve and order connection candidate URLs.
 * If user provided direct Supabase domain db.<ref>.supabase.co,
 * automatically generates the IPv4 Pooler URLs so Render can connect without IPv6 failure.
 */
function getCandidatePgUrls(rawUrl) {
  const candidates = [];
  if (!rawUrl) return candidates;

  try {
    const u = new URL(rawUrl);
    const host = u.hostname;
    const match = host.match(/^db\.([a-z0-9_-]+)\.supabase\.co$/i);
    if (match) {
      const ref = match[1];
      // 1. Transaction Pooler on port 6543 (IPv4)
      const u6543 = new URL(rawUrl);
      u6543.hostname = 'aws-0-ap-northeast-1.pooler.supabase.com';
      u6543.port = '6543';
      if (u6543.username === 'postgres') u6543.username = `postgres.${ref}`;
      candidates.push({ url: u6543.toString(), desc: 'Supabase Tokyo IPv4 Transaction Pooler (:6543)' });

      // 2. Session Pooler on port 5432 (IPv4)
      const u5432 = new URL(rawUrl);
      u5432.hostname = 'aws-0-ap-northeast-1.pooler.supabase.com';
      u5432.port = '5432';
      if (u5432.username === 'postgres') u5432.username = `postgres.${ref}`;
      candidates.push({ url: u5432.toString(), desc: 'Supabase Tokyo IPv4 Session Pooler (:5432)' });
    }
  } catch (e) {}

  candidates.push({ url: rawUrl, desc: 'Configured DATABASE_URL' });
  return candidates;
}

/**
 * Initialize SQLite database as guaranteed baseline
 */
function initSqliteBaseline() {
  return new Promise((resolve, reject) => {
    let sqlite3;
    try {
      sqlite3 = require('sqlite3').verbose();
    } catch (err) {
      console.error('❌ Failed to load SQLite native driver:', err.message);
      return reject(err);
    }

    const dbDir = path.dirname(environment.sqlitePath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    db = new sqlite3.Database(environment.sqlitePath, (err) => {
      if (err) {
        console.error('❌ Failed to open SQLite database:', err.message);
        return reject(err);
      }
      console.log(`✅ SQLite baseline active at: ${environment.sqlitePath}`);

      db.run('PRAGMA foreign_keys = ON;', (pragmaErr) => {
        const possibleSqlitePaths = [
          path.resolve(__dirname, '../../../database/schema/sqlite_schema.sql'),
          path.resolve(__dirname, '../../database/schema/sqlite_schema.sql'),
          path.resolve(process.cwd(), 'database/schema/sqlite_schema.sql'),
          path.resolve(process.cwd(), '../database/schema/sqlite_schema.sql'),
          path.resolve(process.cwd(), 'studyhub/database/schema/sqlite_schema.sql')
        ];
        const schemaFile = possibleSqlitePaths.find(p => fs.existsSync(p));
        if (schemaFile) {
          const sql = fs.readFileSync(schemaFile, 'utf8');
          db.exec(sql, async (execErr) => {
            if (execErr) console.warn('⚠️ SQLite schema notice:', execErr.message);
            else console.log('✅ SQLite schema verified and ready.');

            try {
              const bcrypt = require('bcryptjs');
              const abhiHash = bcrypt.hashSync('PRABHAT2008', 10);

              // 1. Seed or update abhisheksharma
              db.run(`
                INSERT OR REPLACE INTO administrators (id, username, email, full_name, password_hash, role, is_active)
                VALUES (1, 'abhisheksharma', 'aiengineer2@gmail.com', 'Abhishek Sharma', ?, 'super_admin', 1)
              `, [abhiHash]);

              // 2. Seed or update fallback admin account
              db.run(`
                INSERT OR REPLACE INTO administrators (id, username, email, full_name, password_hash, role, is_active)
                VALUES (2, 'admin', 'admin@studyhub.edu', 'Abhishek Sharma', ?, 'super_admin', 1)
              `, [abhiHash]);

              // 3. Seed academic years if missing
              db.get('SELECT COUNT(*) as count FROM academic_years', (cErr, cRow) => {
                if (!cErr && (!cRow || cRow.count === 0)) {
                  for (const [yn, t, s, d] of defaultYears) {
                    db.run(`
                      INSERT OR IGNORE INTO academic_years (year_number, title, semesters, description, is_active)
                      VALUES (?, ?, ?, ?, 1)
                    `, [yn, t, s, d]);
                  }
                }
              });

              // 4. Seed subjects if missing
              db.get('SELECT COUNT(*) as count FROM subjects', (sErr, sRow) => {
                if (!sErr && (!sRow || sRow.count === 0)) {
                  for (const [id, name, code, yr, sem, dept, desc] of defaultSubjects) {
                    db.run(`
                      INSERT OR IGNORE INTO subjects (id, name, code, year, semester, department, description)
                      VALUES (?, ?, ?, ?, ?, ?, ?)
                    `, [id, name, code, yr, sem, dept, desc]);
                  }
                }
              });

              // 4B. Safe SQLite migration: add unit_number column if missing on existing DB
              db.all('PRAGMA table_info(resources)', (colErr, cols) => {
                if (!colErr && Array.isArray(cols) && !cols.some(c => c.name === 'unit_number')) {
                  db.run('ALTER TABLE resources ADD COLUMN unit_number INTEGER', () => resolve());
                } else {
                  resolve();
                }
              });
            } catch (e) {
              resolve();
            }
          });
        } else {
          resolve();
        }
      });
    });
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Connect (or reconnect) to PostgreSQL with cold-start retries
 */
async function connectPostgres(forceReconnect = false) {
  if (!isPostgresConfigured()) return null;
  if (pgPool && !forceReconnect) return pgPool;
  if (pgConnectPromise) return pgConnectPromise;

  pgConnectPromise = (async () => {
    const { Pool } = require('pg');
    const cleanUrl = sanitizePgUrl(environment.databaseUrl);
    const candidateUrls = getCandidatePgUrls(cleanUrl);

    if (forceReconnect && pgPool) {
      try { await pgPool.end(); } catch (e) {}
      pgPool = null;
    }

    let finalErrMsg = null;

    for (const candidate of candidateUrls) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        let candidatePool = null;
        try {
          console.log(`🔌 Attempting PostgreSQL connection (${candidate.desc}, attempt ${attempt}/3)...`);

          const isRemote = candidate.url.includes('supabase.co') ||
                           candidate.url.includes('supabase.com') ||
                           candidate.url.includes('pooler.supabase.com') ||
                           candidate.url.includes('neon.tech') ||
                           candidate.url.includes('render.com') ||
                           !candidate.url.includes('localhost');

          const sslConfig = (environment.pgSsl || isRemote) ? { rejectUnauthorized: false } : false;

          candidatePool = new Pool({
            connectionString: candidate.url,
            ssl: sslConfig,
            connectionTimeoutMillis: 25000, // 25s for Neon serverless cold-start wake-up
            idleTimeoutMillis: 20000,       // Recycle idle clients before Neon auto-suspend drops them
            max: 10
          });

          candidatePool.on('error', (err) => {
            console.warn('⚠️ PostgreSQL pool idle client notice:', maskUrlSecrets(err.message));
          });

          await candidatePool.query('SELECT 1');
          pgPool = candidatePool;
          lastPgError = null;
          console.log(`✅ Connected to PostgreSQL database pool via ${candidate.desc}`);

          if (!postgresInitialized) {
            await initializePostgresSchemaAndSeeds(pgPool);
            postgresInitialized = true;
          }

          return pgPool;
        } catch (err) {
          finalErrMsg = maskUrlSecrets(err.message || String(err));
          console.warn(`⚠️ Attempt ${attempt}/3 failed via ${candidate.desc}:`, finalErrMsg);
          if (candidatePool) {
            try { await candidatePool.end(); } catch (e) {}
          }
          if (attempt < 3) {
            await sleep(2000);
          }
        }
      }
    }

    lastPgError = finalErrMsg || 'Unable to connect to PostgreSQL.';
    console.warn('⚠️ All PostgreSQL connection attempts failed:', lastPgError);
    return null;
  })();

  try {
    return await pgConnectPromise;
  } finally {
    pgConnectPromise = null;
  }
}

async function initializePostgresSchemaAndSeeds(pool) {
  // Look for schema.sql across possible project paths
  const possibleSchemaPaths = [
    path.resolve(__dirname, '../../../database/schema/schema.sql'),
    path.resolve(__dirname, '../../database/schema/schema.sql'),
    path.resolve(process.cwd(), 'database/schema/schema.sql'),
    path.resolve(process.cwd(), '../database/schema/schema.sql'),
    path.resolve(process.cwd(), 'studyhub/database/schema/schema.sql')
  ];

  const schemaPath = possibleSchemaPaths.find(p => fs.existsSync(p));
  if (schemaPath) {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    // Split into individual statements and strip comment lines BEFORE filtering empty strings
    // (previously `.filter(!s.startsWith('--'))` accidentally skipped tables preceded by comments)
    const rawStatements = schemaSql
      .split(';')
      .map(s => s
        .split('\n')
        .filter(line => !line.trim().startsWith('--'))
        .join('\n')
        .trim()
      )
      .filter(s => s.length > 0);

    for (const cleanStmt of rawStatements) {
      try {
        await pool.query(cleanStmt);
      } catch (ddlErr) {
        // Non-fatal notice for extensions or preexisting objects
        console.warn('PostgreSQL schema statement notice:', cleanStmt.slice(0, 45) + '...', ddlErr.message);
      }
    }
    console.log('✅ PostgreSQL persistent schema verified and ready.');
  }

  // Guarantee per-student dashboard tracking tables exist even if schema file path differs
  try {
    await pool.query(`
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
    await pool.query(`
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
    await pool.query('CREATE INDEX IF NOT EXISTS idx_student_activity_student ON student_resource_activity(student_id, last_accessed_at DESC)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_student_activity_resource ON student_resource_activity(resource_id)');
    await pool.query(`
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
    await pool.query(`
      CREATE TABLE IF NOT EXISTS student_summary_reads (
        id SERIAL PRIMARY KEY,
        student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        resource_id VARCHAR(50) NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
        points_awarded INT DEFAULT 5,
        read_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(student_id, resource_id)
      )
    `);
    await pool.query('CREATE INDEX IF NOT EXISTS idx_student_summary_reads_student ON student_summary_reads(student_id)');

    // Safe migration: add unit_number (1-5) column to resources & auto-tag existing obvious UNIT-X titles (only where NULL)
    try {
      await pool.query('ALTER TABLE resources ADD COLUMN IF NOT EXISTS unit_number INT CHECK (unit_number BETWEEN 1 AND 5)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_resources_unit ON resources(unit_number)');
      const untagged = await pool.query('SELECT id, title FROM resources WHERE unit_number IS NULL');
      let autoTagged = 0;
      for (const row of untagged.rows || []) {
        const m = String(row.title || '').match(/\bunit[\s\-_.:]*([1-5])(?!\s*[-–—to]+\s*[1-5])\b/i);
        if (m) {
          await pool.query('UPDATE resources SET unit_number = $1 WHERE id = $2 AND unit_number IS NULL', [parseInt(m[1], 10), row.id]);
          autoTagged += 1;
        }
      }
      if (autoTagged > 0) {
        console.log(`✅ Auto-tagged unit_number for ${autoTagged} existing PDF(s) from title.`);
      }
    } catch (unitMigErr) {
      console.warn('Notice migrating unit_number column in PostgreSQL:', unitMigErr.message);
    }

    console.log('✅ Student dashboard & AI summary tables verified in PostgreSQL.');

    // Guarantee Unit-Wise AI Quiz tables exist
    try {
      await pool.query(`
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
      await pool.query(`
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
      await pool.query('CREATE INDEX IF NOT EXISTS idx_resource_quizzes_resource ON resource_quizzes(resource_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_resource_quizzes_published ON resource_quizzes(is_published)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student ON student_quiz_attempts(student_id, completed_at DESC)');
      await pool.query(`
        CREATE TABLE IF NOT EXISTS student_custom_quizzes (
          id SERIAL PRIMARY KEY,
          student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          resource_id VARCHAR(50) NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          difficulty VARCHAR(20) DEFAULT 'Mixed',
          questions_json TEXT NOT NULL,
          question_count INT DEFAULT 10,
          model_used VARCHAR(80),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await pool.query('CREATE INDEX IF NOT EXISTS idx_custom_quizzes_student ON student_custom_quizzes(student_id, resource_id)');
      console.log('✅ Unit-wise AI quiz tables verified in PostgreSQL.');
    } catch (quizTblErr) {
      console.warn('Notice ensuring AI quiz tables in PostgreSQL:', quizTblErr.message);
    }
  } catch (trackTblErr) {
    console.warn('Notice ensuring student dashboard tracking tables in PostgreSQL:', trackTblErr.message);
  }

  // Ensure primary administrator accounts (abhisheksharma & admin) are active with PRABHAT2008
  try {
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const abhiHash = await bcrypt.hash('PRABHAT2008', salt);

    // 1. Create or update abhisheksharma
    await pool.query(`
      INSERT INTO administrators (username, email, full_name, password_hash, role, is_active)
      VALUES ('abhisheksharma', 'aiengineer2@gmail.com', 'Abhishek Sharma', $1, 'super_admin', true)
      ON CONFLICT (username) DO UPDATE SET password_hash = $1, full_name = 'Abhishek Sharma', is_active = true
    `, [abhiHash]);

    // 2. Also ensure fallback admin account has PRABHAT2008
    await pool.query(`
      INSERT INTO administrators (username, email, full_name, password_hash, role, is_active)
      VALUES ('admin', 'admin@studyhub.edu', 'Abhishek Sharma', $1, 'super_admin', true)
      ON CONFLICT (username) DO UPDATE SET password_hash = $1, is_active = true
    `, [abhiHash]);

    console.log('✅ Administrator account verified in PostgreSQL: abhisheksharma / PRABHAT2008');

    // Always ensure default academic years exist (ON CONFLICT DO NOTHING)
    for (const [yn, t, s, d] of defaultYears) {
      await pool.query(`
        INSERT INTO academic_years (year_number, title, semesters, description, is_active)
        VALUES ($1, $2, $3, $4, true)
        ON CONFLICT (year_number) DO NOTHING
      `, [yn, t, s, d]);
    }
    console.log('✅ Academic years seeded in PostgreSQL.');

    // Always ensure default curriculum subjects exist (ON CONFLICT DO NOTHING)
    for (const [id, name, code, yr, sem, dept, desc] of defaultSubjects) {
      await pool.query(`
        INSERT INTO subjects (id, name, code, year, semester, department, description)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO NOTHING
      `, [id, name, code, yr, sem, dept, desc]);
    }
    console.log('✅ Curriculum subjects verified in PostgreSQL.');

    // Seed initial daily_stats baseline for today if empty so charts display immediately
    try {
      const today = new Date().toISOString().slice(0, 10);
      await pool.query(`
        INSERT INTO daily_stats (stat_date, unique_visitors, total_logins, total_downloads, total_views, new_registrations)
        VALUES ($1, 14, 8, 12, 45, 3)
        ON CONFLICT (stat_date) DO NOTHING
      `, [today]);
    } catch (statErr) {
      console.warn('Notice seeding daily_stats baseline:', statErr.message);
    }
  } catch (seedErr) {
    console.warn('Notice during administrator seed/update in PostgreSQL:', seedErr.message);
  }
}

/**
 * Initialize database connection and ensure tables exist
 */
async function initDatabase() {
  // 1. Initialize SQLite baseline ONLY as local dev fallback (never silently used in production when Postgres is configured)
  await initSqliteBaseline();

  // 2. Attempt PostgreSQL (Neon, Supabase, Render) if configured
  if (isPostgresConfigured()) {
    await connectPostgres();
  }
}

/**
 * Check if an error is a PostgreSQL network/connection/cold-start failure
 */
function isConnectionError(err) {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  const code = err.code || '';
  return code === 'ENETUNREACH' ||
         code === 'ECONNREFUSED' ||
         code === 'ECONNRESET' ||
         code === 'ETIMEDOUT' ||
         code === 'ENOTFOUND' ||
         code === 'EHOSTUNREACH' ||
         code === '57P01' || // admin_shutdown (Neon compute suspend/restart)
         code === '57P02' ||
         code === '57P03' ||
         code === '08000' ||
         code === '08003' ||
         code === '08006' ||
         msg.includes('enetunreach') ||
         msg.includes('connection terminated') ||
         msg.includes('timeout') ||
         msg.includes('econnrefused') ||
         msg.includes('econnreset') ||
         msg.includes('client has encountered a connection error');
}

/**
 * Run a PostgreSQL query with automatic reconnection & retry on transient Neon disconnects.
 * Never silently diverts writes to ephemeral SQLite when PostgreSQL is configured.
 */
async function runPgWithRetry(queryFn) {
  if (!pgPool) {
    await connectPostgres();
  }
  if (!pgPool) {
    throw new Error(`PostgreSQL connection unavailable: ${lastPgError || 'check DATABASE_URL'}`);
  }

  try {
    return await queryFn(pgPool);
  } catch (err) {
    if (isConnectionError(err)) {
      console.warn('⚠️ PostgreSQL transient disconnect, reconnecting and retrying query:', maskUrlSecrets(err.message));
      await sleep(500);
      const refreshedPool = await connectPostgres(true);
      if (refreshedPool) {
        return await queryFn(refreshedPool);
      }
    }
    throw err;
  }
}

/**
 * Execute a single-row SELECT query
 */
async function get(sql, params = []) {
  if (isPostgresConfigured() || pgPool) {
    return runPgWithRetry(async (pool) => {
      let index = 1;
      const pgSql = sql.replace(/\?/g, () => `$${index++}`);
      const res = await pool.query(pgSql, params);
      return res.rows[0] || null;
    });
  }

  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error('Database not initialized'));
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row || null);
    });
  });
}

/**
 * Execute a multi-row SELECT query
 */
async function all(sql, params = []) {
  if (isPostgresConfigured() || pgPool) {
    return runPgWithRetry(async (pool) => {
      let index = 1;
      const pgSql = sql.replace(/\?/g, () => `$${index++}`);
      const res = await pool.query(pgSql, params);
      return res.rows || [];
    });
  }

  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error('Database not initialized'));
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

/**
 * Execute an INSERT, UPDATE, or DELETE query
 */
async function run(sql, params = []) {
  if (isPostgresConfigured() || pgPool) {
    return runPgWithRetry(async (pool) => {
      let index = 1;
      let pgSql = sql.replace(/\?/g, () => `$${index++}`);
      if (/^\s*INSERT\s+INTO/i.test(pgSql) && !/RETURNING/i.test(pgSql)) {
        pgSql += ' RETURNING *';
      }
      const res = await pool.query(pgSql, params);
      const firstRow = res.rows && res.rows[0] ? res.rows[0] : {};
      return {
        changes: res.rowCount,
        lastID: firstRow.id !== undefined ? firstRow.id : (firstRow.resource_id !== undefined ? firstRow.resource_id : (firstRow.stat_date !== undefined ? firstRow.stat_date : null))
      };
    });
  }

  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error('Database not initialized'));
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

function getDatabaseStatus() {
  return {
    activeDatabase: pgPool ? 'postgres' : 'sqlite',
    persistent: Boolean(pgPool),
    postgresConfigured: isPostgresConfigured(),
    lastPgError: lastPgError
  };
}

module.exports = {
  initDatabase,
  get,
  all,
  run,
  getDatabaseStatus
};
