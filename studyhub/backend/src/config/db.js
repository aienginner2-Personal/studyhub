const fs = require('fs');
const path = require('path');
const environment = require('./environment');

let db = null;
let pgPool = null;

/**
 * Initialize database connection and ensure tables exist
 */
async function initDatabase() {
  // 1. PostgreSQL (Recommended for Cloud & Production: Supabase, Neon, Render)
  if (environment.dbType === 'postgres' && environment.databaseUrl) {
    try {
      const { Pool } = require('pg');
      
      // Auto-enable SSL for remote cloud databases (Supabase, Neon, AWS, Render)
      const isRemote = environment.databaseUrl.includes('supabase.co') ||
                       environment.databaseUrl.includes('supabase.com') ||
                       environment.databaseUrl.includes('pooler.supabase.com') ||
                       environment.databaseUrl.includes('neon.tech') ||
                       environment.databaseUrl.includes('render.com') ||
                       !environment.databaseUrl.includes('localhost');

      const sslConfig = (environment.pgSsl || isRemote) ? { rejectUnauthorized: false } : false;

      pgPool = new Pool({
        connectionString: environment.databaseUrl,
        ssl: sslConfig
      });

      // Test connection
      await pgPool.query('SELECT 1');
      console.log('✅ Connected to PostgreSQL database pool.');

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
        await pgPool.query(schemaSql);
        console.log('✅ PostgreSQL schema verified and ready.');
      }

      // Ensure primary administrator account (abhisheksharma / PRABHAT2008) is active and updated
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

        console.log('✅ Administrator account verified: abhisheksharma / PRABHAT2008');

        // Check if academic years need seeding
        const yearsCheck = await pgPool.query('SELECT COUNT(*) as count FROM academic_years');
        if (parseInt(yearsCheck.rows[0].count, 10) === 0) {
          const years = [
            [1, '1st Year', 'Semester 1 & 2', 'Foundations of engineering, mathematics, problem solving, and basic science.'],
            [2, '2nd Year', 'Semester 3 & 4', 'Core data structures, algorithms, discrete mathematics, and OOP.'],
            [3, '3rd Year', 'Semester 5 & 6', 'Operating systems, computer networks, machine learning, and DBMS.'],
            [4, '4th Year', 'Semester 7 & 8', 'Advanced electives, AI/ML deep learning, cloud architectures, and capstone.']
          ];

          for (const [yn, t, s, d] of years) {
            await pgPool.query(`
              INSERT INTO academic_years (year_number, title, semesters, description, is_active)
              VALUES ($1, $2, $3, $4, true)
              ON CONFLICT (year_number) DO NOTHING
            `, [yn, t, s, d]);
          }
          console.log('✅ Initial academic years seeded.');
        }
      } catch (seedErr) {
        console.warn('Notice during administrator seed/update:', seedErr.message);
      }

      return;
    } catch (err) {
      console.warn('⚠️ PostgreSQL connection failed, falling back to SQLite:', err.message);
    }
  }

  // 2. SQLite (Zero-config local database fallback)
  let sqlite3;
  try {
    sqlite3 = require('sqlite3').verbose();
  } catch (err) {
    console.error('❌ Failed to load SQLite native driver:', err.message);
    throw err;
  }

  const dbDir = path.dirname(environment.sqlitePath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(environment.sqlitePath, (err) => {
      if (err) {
        console.error('❌ Failed to open SQLite database:', err.message);
        return reject(err);
      }
      console.log(`✅ Connected to SQLite database at: ${environment.sqlitePath}`);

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
          db.exec(sql, (execErr) => {
            if (execErr) console.warn('⚠️ SQLite schema notice:', execErr.message);
            else console.log('✅ SQLite schema verified and ready.');

            try {
              const bcrypt = require('bcryptjs');
              const abhiHash = bcrypt.hashSync('PRABHAT2008', 10);
              db.run(`
                INSERT OR REPLACE INTO administrators (id, username, email, full_name, password_hash, role, is_active)
                VALUES (1, 'abhisheksharma', 'aiengineer2@gmail.com', 'Abhishek Sharma', ?, 'super_admin', 1)
              `, [abhiHash], () => {
                resolve();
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

function get(sql, params = []) {
  if (pgPool) {
    let index = 1;
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
    return pgPool.query(pgSql, params).then(res => res.rows[0] || null);
  }
  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error('Database not initialized'));
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row || null);
    });
  });
}

function all(sql, params = []) {
  if (pgPool) {
    let index = 1;
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
    return pgPool.query(pgSql, params).then(res => res.rows || []);
  }
  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error('Database not initialized'));
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

function run(sql, params = []) {
  if (pgPool) {
    let index = 1;
    let pgSql = sql.replace(/\?/g, () => `$${index++}`);
    // If INSERT without RETURNING, append RETURNING id
    if (/^\s*INSERT\s+INTO/i.test(pgSql) && !/RETURNING/i.test(pgSql)) {
      pgSql += ' RETURNING id';
    }
    return pgPool.query(pgSql, params).then(res => ({
      changes: res.rowCount,
      lastID: res.rows[0] ? res.rows[0].id : null
    }));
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
