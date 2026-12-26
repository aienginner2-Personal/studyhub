const multer = require('multer');
const path = require('path');
const fs = require('fs');
const environment = require('../config/environment');

// Ensure upload directory exists
if (!fs.existsSync(environment.localStorageDir)) {
  fs.mkdirSync(environment.localStorageDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, environment.localStorageDir);
  },
  filename: function (req, file, cb) {
    // Generate clean, collision-free filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const sanitizedOriginal = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${uniqueSuffix}-${sanitizedOriginal}`);
  }
});

// File Filter: Strictly allow only PDFs (tolerates Windows octet-stream / empty MIME when extension is .pdf)
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  const allowedMimes = ['application/pdf', 'application/x-pdf', 'application/octet-stream', ''];
  if (ext === '.pdf' && allowedMimes.includes(mime)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF documents (.pdf) are permitted.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: environment.maxFileSizeMb * 1024 * 1024 // e.g. 50MB
  },
  fileFilter: fileFilter
});

module.exports = upload;
