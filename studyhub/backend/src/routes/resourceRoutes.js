const express = require('express');
const router = express.Router();
const resourceController = require('../controllers/resourceController');
const { verifyStudentToken, optionalStudentToken } = require('../middleware/auth');

// Public listing & metadata endpoints
router.get('/', optionalStudentToken, resourceController.getAllResources);
router.get('/subjects', resourceController.getSubjects);
router.get('/academic-years', resourceController.getAcademicYears);
router.get('/stats', resourceController.getPortalStats);
router.get('/:id', optionalStudentToken, resourceController.getResourceById);

// PDF preview (inline)
router.get('/:id/preview', optionalStudentToken, resourceController.previewResource);

// PROTECTED PDF Download: Compulsory login required!
router.get('/:id/download', verifyStudentToken, resourceController.downloadResource);

module.exports = router;
