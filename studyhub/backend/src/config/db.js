const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const environment = require('./environment');

let db = null;
let pgPool = null;

/**
 * Initialize database connection and ensure tables exist
 */
async function initDatabase() {
  if (environment.dbType === 'postgres' && environment.databaseUrl) {
    try {
      const { Pool } = require('pg');
      pgPool = new Pool({
        connectionString: environment.databaseUrl,
        ssl: environment.pgSsl ? { rejectUnauthorized: false } : false
      });
      console.log(' Connected to PostgreSQL database pool.');
      
      // Run postgres schema if needed
      const schemaPath = path.resolve(__dirname, '../../database/schema/schema.sql');
      if (fs.existsSync(schemaPath)) {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        await pgPool.query(schemaSql);
        console.log(' PostgreSQL schema verified.');
      }
      return;
    } catch (err) {
      console.warn('⚠️ PostgreSQL connection failed, falling back to SQLite:', err.message);
    }
  }

  // Default to SQLite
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
      console.log(` Connected to SQLite database at: ${environment.sqlitePath}`);
      
      // Enable foreign keys
      db.run('PRAGMA foreign_keys = ON;', (pragmaErr) => {
        if (pragmaErr) console.warn('Could not enable foreign keys:', pragmaErr.message);

        // Execute initial SQLite schema
        const schemaFile = path.resolve(__dirname, '../../../database/schema/sqlite_schema.sql');
        if (fs.existsSync(schemaFile)) {
          const sql = fs.readFileSync(schemaFile, 'utf8');
          db.exec(sql, (execErr) => {
            if (execErr) {
              console.error('❌ Error executing SQLite schema:', execErr.message);
              return reject(execErr);
            }
            console.log(' SQLite schema verified and ready.');
            resolve();
          });
        } else {
          resolve();
        }
      });
    });
  });
}

/**
 * Execute single row retrieval
 */
function get(sql, params = []) {
  if (pgPool) {
    // Convert ? to $1, $2 for postgres
    let index = 1;
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
    return pgPool.query(pgSql, params).then(res => res.rows[0] || null);
  }
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row || null);
    });
  });
}

/**
 * Execute multiple rows retrieval
 */
function all(sql, params = []) {
  if (pgPool) {
    let index = 1;
    const pgSql = sql.replace(/\?/g, () => `$${index++}`);
    return pgPool.query(pgSql, params).then(res => res.rows || []);
  }
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

/**
 * Execute INSERT / UPDATE / DELETE
 */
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
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

/**
 * Execute raw statements block
 */
function exec(sql) {
  if (pgPool) {
    return pgPool.query(sql);
  }
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

module.exports = {
  initDatabase,
  get,
  all,
  run,
  exec
};
