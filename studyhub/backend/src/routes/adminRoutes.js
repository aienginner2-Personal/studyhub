const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyAdminToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Enforce Admin Authentication on all admin routes
router.use(verifyAdminToken);

// 1. Dashboard Overview
router.get('/dashboard/overview', adminController.getDashboardOverview);

// 2. Student Management
router.get('/students', adminController.getStudentsList);
router.patch('/students/:id/status', adminController.updateStudentStatus);
router.delete('/students/:id', adminController.deleteStudent);

// 3. Resource Management
router.post('/resources', upload.single('pdf'), adminController.createResource);
router.put('/resources/:id', adminController.updateResource);
router.post('/resources/:id/replace-file', upload.single('pdf'), adminController.replaceResourceFile);
router.delete('/resources/:id', adminController.deleteResource);

// 4. Dynamic Subject Management
router.post('/subjects', adminController.createSubject);
router.put('/subjects/:id', adminController.updateSubject);
router.delete('/subjects/:id', adminController.deleteSubject);

// 5. Feedback Management & Google Sheets Sync
router.get('/feedback', adminController.getAllFeedback);
router.post('/feedback/sync-sheets', adminController.triggerSheetsSync);
router.get('/feedback/export', adminController.exportFeedbackCsv);

// 6. Analytics Charts Data
router.get('/analytics', adminController.getDetailedAnalytics);

// 7. Security: Change Admin Password & Profile
router.post('/change-password', adminController.changeAdminPassword);
router.put('/profile', adminController.updateAdminProfile);

// 8. Cloud Storage Status & Neon -> Cloudflare R2 Migration
router.get('/storage/status', adminController.getStorageStatus);
router.post('/storage/migrate-r2', adminController.migrateNeonToR2);

module.exports = router;
