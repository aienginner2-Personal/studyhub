const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const environment = require('./config/environment');
const { initDatabase, getDatabaseStatus } = require('./config/db');
const cloudStorageService = require('./services/cloudStorageService');
const r2StorageService = require('./services/r2StorageService');
const geminiService = require('./services/geminiService');
const { trackPageView } = require('./middleware/analytics');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const adminRoutes = require('./routes/adminRoutes');
const studentRoutes = require('./routes/studentRoutes');
const aiRoutes = require('./routes/aiRoutes');
const quizRoutes = require('./routes/quizRoutes');

const app = express();

// Security Headers with Helmet - configured to allow PDF previews in iframes
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false,
  frameguard: false, // Allows PDF preview modals on frontend domains
  contentSecurityPolicy: false
}));

// CORS Configuration - Permissive for dev, supports frontend and admin portals & all Vercel previews
const allowedOrigins = [
  environment.frontendUrl,
  environment.adminUrl,
  'https://studyhub-two-theta.vercel.app',
  'https://studyhub-ld6t.vercel.app',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001'
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, postman)
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.indexOf(origin) !== -1 ||
      origin.endsWith('.vercel.app') ||
      origin.includes('vercel.app') ||
      origin.includes('studyhub') ||
      environment.nodeEnv === 'development'
    ) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy does not allow access from this origin.'));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-session-id', 'Range', 'If-Modified-Since', 'Cache-Control'],
  exposedHeaders: ['Content-Length', 'Content-Range', 'Accept-Ranges', 'Content-Disposition']
}));

// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global Rate Limiting (skip high-frequency PDF byte-range chunk requests so multi-page PDF reading never triggers 429)
const globalLimiter = rateLimit({
  windowMs: environment.rateLimitWindowMs,
  max: environment.rateLimitMax,
  skip: (req) => /\/resources\/[^/]+\/(preview|download)$/.test(req.path || '') || (req.path === '/student/heartbeat' && Boolean(req.headers.authorization)),
  message: { success: false, message: 'Too many requests from this IP, please try again later.' }
});
app.use('/api', globalLimiter);

// Stricter Rate Limiting on Auth Endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: environment.authRateLimitMax,
  message: { success: false, message: 'Too many authentication attempts, please try again later.' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/admin/login', authLimiter);

// Non-invasive Usage Tracking Middleware
app.use(trackPageView);

// API Health Check (reports REAL active database connection state)
app.get('/api/health', (req, res) => {
  const dbStatus = getDatabaseStatus();
  const storageProvider = cloudStorageService.getActiveProvider();
  res.json({
    status: 'healthy',
    platform: 'StudyHub B.Tech Platform',
    timestamp: new Date().toISOString(),
    database: dbStatus.activeDatabase,
    persistent: dbStatus.persistent,
    postgresConfigured: dbStatus.postgresConfigured,
    lastPgError: dbStatus.lastPgError,
    cloudStorageConfigured: cloudStorageService.isCloudStorageConfigured(),
    storageProvider,
    storageLabel: cloudStorageService.getProviderLabel(storageProvider),
    aiConfigured: geminiService.isAiConfigured()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  if (err.name === 'MulterError') {
    return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
  }
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error occurred.'
  });
});

// Initialize Database & Start Server
async function startServer() {
  try {
    await initDatabase();
    if (r2StorageService.isR2Configured()) {
      r2StorageService.ensureCorsConfigured().catch(() => {});
    }
    
    app.listen(environment.port, () => {
      console.log('========================================================');
      console.log(`🚀 StudyHub Backend API Server running on port ${environment.port}`);
      console.log(`🌐 API Base URL: ${environment.apiBaseUrl}`);
      console.log(`📁 Local Storage: ${environment.localStorageDir}`);
      console.log(`🛡️ CORS Origins: ${allowedOrigins.join(', ')}`);
      console.log('========================================================');
    });
  } catch (err) {
    console.error('❌ Failed to start StudyHub backend server:', err);
    process.exit(1);
  }
}

startServer();

module.exports = app;
