const fs = require('fs');
const path = require('path');
const environment = require('../config/environment');

/**
 * Storage Service to handle local files and cloud providers
 */
const storageService = {
  /**
   * Get physical absolute path for a stored file
   */
  getFilePath(fileName) {
    return path.join(environment.localStorageDir, fileName);
  },

  /**
   * Check if file exists on disk
   */
  fileExists(fileName) {
    const fullPath = this.getFilePath(fileName);
    return fs.existsSync(fullPath);
  },

  /**
   * Safely delete an existing file when replaced or removed
   */
  deleteFile(fileName) {
    try {
      if (!fileName) return false;
      const fullPath = this.getFilePath(fileName);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        return true;
      }
    } catch (err) {
      console.warn(`Could not delete file ${fileName}:`, err.message);
    }
    return false;
  },

  /**
   * Helper to format bytes into readable string (e.g., "4.8 MB")
   */
  formatBytes(bytes, decimals = 1) {
    if (!bytes || bytes === 0) return '0 KB';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }
};

module.exports = storageService;
