const fs = require('fs');
const path = require('path');
const environment = require('./environment');

let db = null;
let pgPool = null;

/**
 * Initialize database connection and ensure tables exist
 */
async function initDatabase() {
  // 1. PostgreSQL (Recommended for Production & Cloud: Supabase, Neon, Render Postgres)
  if (environment.dbType === 'postgres' && environment.databaseUrl) {
    try {
      const { Pool } = require('pg');
      pgPool = new Pool({
        connectionString: environment.databaseUrl,
        ssl: environment.pgSsl ? { rejectUnauthorized: false } : false
      });

      // Test PostgreSQL connection
      await pgPool.query('SELECT 1');
      console.log('✅ Connected to PostgreSQL database pool.');

      // Run schema if needed
      const schemaPath = path.resolve(__dirname, '../../../database/schema/schema.sql');
      if (fs.existsSync(schemaPath)) {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        await pgPool.query(schemaSql);
        console.log('✅ PostgreSQL schema verified and ready.');
      }
      return;
    } catch (err) {
      console.warn('⚠️ PostgreSQL connection failed, checking SQLite fallback:', err.message);
    }
  }

  // 2. SQLite (Zero-config local database)
  // Lazy-load sqlite3 inside function to avoid top-level load errors on cloud containers
  let sqlite3;
  try {
    sqlite3 = require('sqlite3').verbose();
  } catch (err) {
    console.error('❌ Failed to load SQLite native driver:', err.message);
    console.error('💡 Hint: On cloud providers like Render, set DATABASE_URL (Supabase/PostgreSQL) or use build command: npm rebuild sqlite3 --build-from-source');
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

      // Enable foreign keys
      db.run('PRAGMA foreign_keys = ON;', (pragmaErr) => {
        const schemaFile = path.resolve(__dirname, '../../../database/schema/sqlite_schema.sql');
        if (fs.existsSync(schemaFile)) {
          const sql = fs.readFileSync(schemaFile, 'utf8');
          db.exec(sql, (execErr) => {
            if (execErr) {
              console.warn('⚠️ SQLite schema notice:', execErr.message);
            } else {
              console.log('✅ SQLite schema verified and ready.');
            }
            resolve();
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
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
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
