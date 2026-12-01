const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const storageService = require('../services/storageService');
const { recordEvent } = require('../middleware/analytics');

/**
 * Get all resources with search, year, department, category, and subject filters
 */
async function getAllResources(req, res) {
  try {
    const {
      year,
      department,
      semester,
      subject_id,
      category,
      search,
      page = 1,
      limit = 50
    } = req.query;

    let query = 'SELECT * FROM resources WHERE is_available = TRUE';
    const params = [];

    if (year) {
      query += ' AND year = ?';
      params.push(parseInt(year, 10));
    }

    if (department && department !== 'all') {
      // 'both' applies to both cse and aiml
      query += " AND (department = ? OR department = 'both')";
      params.push(department);
    }

    if (semester) {
      query += ' AND semester = ?';
      params.push(parseInt(semester, 10));
    }

    if (subject_id && subject_id !== 'all') {
      query += ' AND subject_id = ?';
      params.push(subject_id);
    }

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim().toLowerCase()}%`;
      query += ' AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(subject_name) LIKE ? OR LOWER(subject_code) LIKE ?)';
      params.push(term, term, term, term);
    }

    query += ' ORDER BY created_at DESC, year ASC, semester ASC, title ASC';

    const resources = await db.all(query, params);

    return res.json({
      success: true,
      count: resources.length,
      resources
    });
  } catch (error) {
    console.error('Error fetching resources:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch resources.'
    });
  }
}

/**
 * Get single resource details and record a view
 */
async function getResourceById(req, res) {
  try {
    const { id } = req.params;
    const resource = await db.get('SELECT * FROM resources WHERE id = ?', [id]);

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    // Increment view count
    await db.run('UPDATE resources SET views_count = views_count + 1 WHERE id = ?', [id]);
    await recordEvent('resource_view', { resourceId: id, req });

    return res.json({
      success: true,
      resource: {
        ...resource,
        views_count: resource.views_count + 1
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error retrieving resource.' });
  }
}

/**
 * Helper to ensure the physical PDF file exists on disk,
 * automatically restoring it from persistent database storage if the container was restarted.
 */
async function ensurePhysicalFile(resource) {
  if (!resource) return null;
  const physicalPath = storageService.getFilePath(resource.file_name);
  if (fs.existsSync(physicalPath)) {
    return physicalPath;
  }

  // If container restarted and wiped local disk, auto-recover from database!
  try {
    const fileRow = await db.get('SELECT file_data FROM resource_files WHERE resource_id = ?', [resource.id]);
    if (fileRow && fileRow.file_data) {
      const dir = path.dirname(physicalPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const fileBuf = Buffer.isBuffer(fileRow.file_data) ? fileRow.file_data : Buffer.from(fileRow.file_data);
      fs.writeFileSync(physicalPath, fileBuf);
      console.log(`✅ Auto-recovered PDF file from persistent database: ${resource.file_name}`);
      return physicalPath;
    }
  } catch (err) {
    console.warn('Persistent file recovery notice:', err.message);
  }

  return null;
}

/**
 * Download Protected PDF File (COMPULSORY: Must be logged-in Student)
 */
async function downloadResource(req, res) {
  try {
    const { id } = req.params;
    const resource = await db.get('SELECT * FROM resources WHERE id = ?', [id]);

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    if (!resource.is_available) {
      return res.status(403).json({ success: false, message: 'This resource is temporarily unavailable.' });
    }

    const physicalPath = await ensurePhysicalFile(resource);
    
    // Check if physical file exists on server
    if (!physicalPath || !fs.existsSync(physicalPath)) {
      // If it's a seed or sample URL, redirect safely or return dummy buffer
      if (resource.file_path && resource.file_path.startsWith('http')) {
        return res.redirect(resource.file_path);
      }
      return res.status(404).json({
        success: false,
        message: 'The requested PDF file is not found on the server storage.'
      });
    }

    // Increment downloads count in database
    await db.run('UPDATE resources SET downloads_count = downloads_count + 1 WHERE id = ?', [id]);

    // Record usage analytics event
    await recordEvent('pdf_download', {
      userId: req.student ? req.student.user_id : 'auth_user',
      resourceId: id,
      req
    });

    // Send file as attachment download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(resource.title || 'study-material')}.pdf"`);
    
    const fileStream = fs.createReadStream(physicalPath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download error:', error);
    return res.status(500).json({ success: false, message: 'Download failed.' });
  }
}

/**
 * Preview PDF file in browser (Inline viewer)
 */
async function previewResource(req, res) {
  try {
    const { id } = req.params;
    const resource = await db.get('SELECT * FROM resources WHERE id = ?', [id]);

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    const physicalPath = await ensurePhysicalFile(resource);
    if (!physicalPath || !fs.existsSync(physicalPath)) {
      if (resource.file_path && resource.file_path.startsWith('http')) {
        return res.redirect(resource.file_path);
      }
      return res.status(404).json({ success: false, message: 'PDF document not found on server.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(resource.title || 'document')}.pdf"`);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.removeHeader('X-Frame-Options');
    
    const fileStream = fs.createReadStream(physicalPath);
    fileStream.pipe(res);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Preview failed.' });
  }
}

/**
 * Get all subjects list grouped by year and semester
 */
async function getSubjects(req, res) {
  try {
    const { year, department } = req.query;
    let query = 'SELECT * FROM subjects WHERE 1=1';
    const params = [];

    if (year) {
      query += ' AND year = ?';
      params.push(parseInt(year, 10));
    }
    if (department && department !== 'all') {
      query += " AND (department = ? OR department = 'both')";
      params.push(department);
    }

    query += ' ORDER BY year ASC, semester ASC, name ASC';
    const subjects = await db.all(query, params);

    return res.json({ success: true, subjects });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch subjects.' });
  }
}

/**
 * Get all academic years configuration
 */
async function getAcademicYears(req, res) {
  try {
    const years = await db.all('SELECT * FROM academic_years WHERE is_active = TRUE ORDER BY year_number ASC');
    return res.json({ success: true, years });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch academic years.' });
  }
}

/**
 * Get Public Platform Stats Summary for Home page
 */
async function getPortalStats(req, res) {
  try {
    const studentsCount = await db.get("SELECT COUNT(*) as count FROM students WHERE account_status = 'active'");
    const resourcesCount = await db.get('SELECT COUNT(*) as count FROM resources WHERE is_available = TRUE');
    const downloadsSum = await db.get('SELECT SUM(downloads_count) as total FROM resources');
    const pyqsCount = await db.get("SELECT COUNT(*) as count FROM resources WHERE category = 'pyq' AND is_available = TRUE");
    
    // Total visits estimate from daily stats + baseline
    const statsSum = await db.get('SELECT SUM(unique_visitors) as visitors, SUM(total_views) as views FROM daily_stats');

    return res.json({
      success: true,
      stats: {
        totalStudents: studentsCount ? studentsCount.count : 0,
        totalResources: resourcesCount ? resourcesCount.count : 0,
        totalDownloads: (downloadsSum && downloadsSum.total) ? downloadsSum.total : 0,
        totalPYQs: pyqsCount ? pyqsCount.count : 0,
        totalVisits: (statsSum && statsSum.views) ? Math.max(1450, statsSum.views + 1450) : 1450
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
}

module.exports = {
  getAllResources,
  getResourceById,
  downloadResource,
  previewResource,
  getSubjects,
  getAcademicYears,
  getPortalStats
};
