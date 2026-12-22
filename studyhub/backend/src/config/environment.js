const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const environment = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:5000',
  
  frontendUrl: process.env.FRONTEND_URL || 'https://bsacet-studyhub.vercel.app',
  adminUrl: process.env.ADMIN_URL || 'https://studyhub-ld6t.vercel.app',
  
  dbType: process.env.DB_TYPE || 'sqlite',
  sqlitePath: process.env.DB_SQLITE_PATH || path.resolve(__dirname, '../../../storage/studyhub.db'),
  
  databaseUrl: process.env.DATABASE_URL || '',
  pgHost: process.env.PG_HOST || 'localhost',
  pgPort: parseInt(process.env.PG_PORT, 10) || 5432,
  pgUser: process.env.PG_USER || 'postgres',
  pgPassword: process.env.PG_PASSWORD || '',
  pgDatabase: process.env.PG_DATABASE || 'studyhub',
  pgSsl: process.env.PG_SSL === 'true',
  
  jwtStudentSecret: process.env.JWT_STUDENT_SECRET || 'studyhub_student_jwt_fallback_secret_key_2026',
  jwtAdminSecret: process.env.JWT_ADMIN_SECRET || 'studyhub_admin_jwt_fallback_secret_key_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtAdminExpiresIn: process.env.JWT_ADMIN_EXPIRES_IN || '24h',
  
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  localStorageDir: path.resolve(__dirname, '../../../storage/uploads/pdfs'),
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 50,
  
  supabaseUrl: (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, ''),
  supabaseKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  supabaseBucket: (process.env.SUPABASE_BUCKET || 'studyhub-pdfs').trim(),

  blobReadWriteToken: (process.env.BLOB_READ_WRITE_TOKEN || '').trim(),

  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),

  r2AccountId: (process.env.R2_ACCOUNT_ID || '').trim(),
  r2AccessKeyId: (process.env.R2_ACCESS_KEY_ID || '').trim(),
  r2SecretAccessKey: (process.env.R2_SECRET_ACCESS_KEY || '').trim(),
  r2BucketName: (process.env.R2_BUCKET_NAME || 'studyhub-pdfs').trim(),
  r2PublicUrl: (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, ''),
  
  googleServiceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '',
  googlePrivateKey: process.env.GOOGLE_PRIVATE_KEY ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n') : '',
  googleSheetId: process.env.GOOGLE_SHEET_ID || '',
  googleSheetRange: process.env.GOOGLE_SHEET_RANGE || 'Feedback!A:G',
  googleAppsScriptUrl: process.env.GOOGLE_APPS_SCRIPT_URL || '',
  
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 300,
  authRateLimitMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 20,
};

module.exports = environment;
