const fs = require('fs');
const path = require('path');
const environment = require('./environment');

let db = null;
let pgPool = null;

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

              resolve();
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

/**
 * Initialize database connection and ensure tables exist
 */
async function initDatabase() {
  // 1. Always initialize SQLite baseline so an immediate fallback is ready
  await initSqliteBaseline();

  // 2. Attempt PostgreSQL (Supabase, Neon, Render) if configured
  const shouldTryPostgres = environment.databaseUrl && 
    (environment.dbType === 'postgres' || environment.databaseUrl.startsWith('postgres'));

  if (shouldTryPostgres) {
    const { Pool } = require('pg');
    const candidateUrls = getCandidatePgUrls(environment.databaseUrl);

    for (const candidate of candidateUrls) {
      try {
        console.log(`🔌 Attempting connection to: ${candidate.desc}...`);
        
        const isRemote = candidate.url.includes('supabase.co') ||
                         candidate.url.includes('supabase.com') ||
                         candidate.url.includes('pooler.supabase.com') ||
                         candidate.url.includes('neon.tech') ||
                         candidate.url.includes('render.com') ||
                         !candidate.url.includes('localhost');

        const sslConfig = (environment.pgSsl || isRemote) ? { rejectUnauthorized: false } : false;

        const candidatePool = new Pool({
          connectionString: candidate.url,
          ssl: sslConfig,
          connectionTimeoutMillis: 5000 // 5s connection timeout
        });

        // Test connection
        await candidatePool.query('SELECT 1');
        pgPool = candidatePool;
        console.log(`✅ Connected to PostgreSQL database pool via ${candidate.desc}`);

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
          // Split into individual statements to prevent single statement failure from aborting schema creation
          const rawStatements = schemaSql
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));

          for (const rawStmt of rawStatements) {
            // Strip leading comment lines
            const cleanStmt = rawStmt
              .split('\n')
              .filter(line => !line.trim().startsWith('--'))
              .join('\n')
              .trim();

            if (cleanStmt) {
              try {
                await pgPool.query(cleanStmt);
              } catch (ddlErr) {
                // Non-fatal notice for extensions or preexisting objects
                console.warn('PostgreSQL schema statement notice:', cleanStmt.slice(0, 35) + '...', ddlErr.message);
              }
            }
          }
          console.log('✅ PostgreSQL persistent schema verified and ready.');
        }

        // Ensure primary administrator accounts (abhisheksharma & admin) are active with PRABHAT2008
        try {
          const bcrypt = require('bcryptjs');
          const salt = await bcrypt.genSalt(10);
          const abhiHash = await bcrypt.hash('PRABHAT2008', salt);

          // 1. Create or update abhisheksharma
          await pgPool.query(`
            INSERT INTO administrators (username, email, full_name, password_hash, role, is_active)
            VALUES ('abhisheksharma', 'aiengineer2@gmail.com', 'Abhishek Sharma', $1, 'super_admin', true)
            ON CONFLICT (username) DO UPDATE SET password_hash = $1, full_name = 'Abhishek Sharma', is_active = true
          `, [abhiHash]);

          // 2. Also ensure fallback admin account has PRABHAT2008
          await pgPool.query(`
            INSERT INTO administrators (username, email, full_name, password_hash, role, is_active)
            VALUES ('admin', 'admin@studyhub.edu', 'Abhishek Sharma', $1, 'super_admin', true)
            ON CONFLICT (username) DO UPDATE SET password_hash = $1, is_active = true
          `, [abhiHash]);

          console.log('✅ Administrator account verified in PostgreSQL: abhisheksharma / PRABHAT2008');

          // Always ensure default academic years exist (ON CONFLICT DO NOTHING)
          for (const [yn, t, s, d] of defaultYears) {
            await pgPool.query(`
              INSERT INTO academic_years (year_number, title, semesters, description, is_active)
              VALUES ($1, $2, $3, $4, true)
              ON CONFLICT (year_number) DO NOTHING
            `, [yn, t, s, d]);
          }
          console.log('✅ Academic years seeded in PostgreSQL.');

          // Always ensure default curriculum subjects exist (ON CONFLICT DO NOTHING)
          for (const [id, name, code, yr, sem, dept, desc] of defaultSubjects) {
            await pgPool.query(`
              INSERT INTO subjects (id, name, code, year, semester, department, description)
              VALUES ($1, $2, $3, $4, $5, $6, $7)
              ON CONFLICT (id) DO NOTHING
            `, [id, name, code, yr, sem, dept, desc]);
          }
          console.log('✅ Curriculum subjects verified in PostgreSQL.');

          // Seed initial daily_stats baseline for today if empty so charts display immediately
          try {
            const today = new Date().toISOString().slice(0, 10);
            await pgPool.query(`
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

        // Successfully connected to PostgreSQL, exit candidate loop
        return;
      } catch (err) {
        console.warn(`⚠️ Failed to connect via ${candidate.desc}:`, err.message);
      }
    }

    console.warn('⚠️ All PostgreSQL connection candidates failed. Seamlessly running on SQLite database.');
    if (pgPool) {
      try { await pgPool.end(); } catch (e) {}
      pgPool = null;
    }
  }
}

/**
 * Check if an error is a PostgreSQL network/connection failure
 */
function isConnectionError(err) {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  const code = err.code || '';
  return code === 'ENETUNREACH' ||
         code === 'ECONNREFUSED' ||
         code === 'ETIMEDOUT' ||
         code === 'ENOTFOUND' ||
         code === 'EHOSTUNREACH' ||
         msg.includes('enetunreach') ||
         msg.includes('connection terminated') ||
         msg.includes('timeout') ||
         msg.includes('econnrefused');
}

/**
 * Execute a single-row SELECT query
 */
async function get(sql, params = []) {
  if (pgPool) {
    try {
      let index = 1;
      const pgSql = sql.replace(/\?/g, () => `$${index++}`);
      const res = await pgPool.query(pgSql, params);
      return res.rows[0] || null;
    } catch (err) {
      if (isConnectionError(err)) {
        console.warn('⚠️ PostgreSQL query failed with connection error, falling back to SQLite:', err.message);
        if (pgPool) {
          try { await pgPool.end(); } catch (e) {}
          pgPool = null;
        }
      } else {
        throw err;
      }
    }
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
  if (pgPool) {
    try {
      let index = 1;
      const pgSql = sql.replace(/\?/g, () => `$${index++}`);
      const res = await pgPool.query(pgSql, params);
      return res.rows || [];
    } catch (err) {
      if (isConnectionError(err)) {
        console.warn('⚠️ PostgreSQL query failed with connection error, falling back to SQLite:', err.message);
        if (pgPool) {
          try { await pgPool.end(); } catch (e) {}
          pgPool = null;
        }
      } else {
        throw err;
      }
    }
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
  if (pgPool) {
    try {
      let index = 1;
      let pgSql = sql.replace(/\?/g, () => `$${index++}`);
      if (/^\s*INSERT\s+INTO/i.test(pgSql) && !/RETURNING/i.test(pgSql)) {
        pgSql += ' RETURNING *';
      }
      const res = await pgPool.query(pgSql, params);
      const firstRow = res.rows && res.rows[0] ? res.rows[0] : {};
      return {
        changes: res.rowCount,
        lastID: firstRow.id !== undefined ? firstRow.id : (firstRow.resource_id !== undefined ? firstRow.resource_id : (firstRow.stat_date !== undefined ? firstRow.stat_date : null))
      };
    } catch (err) {
      if (isConnectionError(err)) {
        console.warn('⚠️ PostgreSQL query failed with connection error, falling back to SQLite:', err.message);
        if (pgPool) {
          try { await pgPool.end(); } catch (e) {}
          pgPool = null;
        }
      } else {
        throw err;
      }
    }
  }

  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error('Database not initialized'));
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

module.exports = {
  initDatabase,
  get,
  all,
  run
};
