const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const storageService = require('../services/storageService');
const cloudStorageService = require('../services/cloudStorageService');
const cacheService = require('../services/cacheService');
const { recordEvent } = require('../middleware/analytics');

// Deduplicates concurrent Neon -> disk PDF recoveries and lazy cloud migrations
const inFlightRestores = new Map();
const inFlightCloudMigrations = new Set();

function scheduleLazyCloudMigration(resource, physicalPath) {
  if (!cloudStorageService.isCloudStorageConfigured() || !resource || cloudStorageService.isCloudPath(resource.file_path)) {
    return;
  }
  if (inFlightCloudMigrations.has(resource.id)) return;
  inFlightCloudMigrations.add(resource.id);

  setImmediate(async () => {
    try {
      if (!physicalPath || !fs.existsSync(physicalPath)) return;
      const buffer = fs.readFileSync(physicalPath);
      const storedPath = await cloudStorageService.uploadPdf(resource.file_name, buffer, resource.file_type || 'application/pdf');
      const verified = await cloudStorageService.verifyStoredObject(storedPath);
      if (verified) {
        await db.run('UPDATE resources SET file_path = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [storedPath, resource.id]);
        await db.run('DELETE FROM resource_files WHERE resource_id = ?', [resource.id]);
        cacheService.invalidatePrefix(`resource_meta:${resource.id}`);
        cacheService.invalidatePrefix('resources:');
        console.log(`✅ Auto-migrated PDF to ${cloudStorageService.getProviderLabel()}: ${storedPath}`);
      }
    } catch (err) {
      console.warn(`⚠️ Lazy cloud migration notice for ${resource.id}:`, err.message);
    } finally {
      inFlightCloudMigrations.delete(resource.id);
    }
  });
}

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
      unit,
      unit_number,
      search,
      limit
    } = req.query;

    const unitParam = unit || unit_number;
    const cacheKey = `resources:${JSON.stringify({ year, department, semester, subject_id, category, unitParam, search, limit })}`;
    const cached = cacheService.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=30');
      return res.json(cached);
    }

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

    if (unitParam && unitParam !== 'all') {
      if (unitParam === 'unassigned') {
        query += ' AND unit_number IS NULL';
      } else {
        const parsedUnit = parseInt(unitParam, 10);
        if (parsedUnit >= 1 && parsedUnit <= 5) {
          query += ' AND unit_number = ?';
          params.push(parsedUnit);
        }
      }
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim().toLowerCase()}%`;
      query += ' AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(subject_name) LIKE ? OR LOWER(subject_code) LIKE ?)';
      params.push(term, term, term, term);
    }

    query += ' ORDER BY created_at DESC, year ASC, semester ASC, title ASC';

    const parsedLimit = parseInt(limit, 10);
    if (!Number.isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 500) {
      query += ' LIMIT ?';
      params.push(parsedLimit);
    }

    const resources = await db.all(query, params);
    const payload = {
      success: true,
      count: resources.length,
      resources
    };

    cacheService.set(cacheKey, payload, 45000);
    res.setHeader('Cache-Control', 'public, max-age=30');
    return res.json(payload);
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
 * deduplicating concurrent recoveries from Neon PostgreSQL and writing atomically.
 */
async function ensurePhysicalFile(resource) {
  if (!resource) return null;
  const physicalPath = storageService.getFilePath(resource.file_name);
  if (fs.existsSync(physicalPath)) {
    return physicalPath;
  }

  if (inFlightRestores.has(resource.id)) {
    return inFlightRestores.get(resource.id);
  }

  const restorePromise = (async () => {
    try {
      const fileRow = await db.get('SELECT file_data FROM resource_files WHERE resource_id = ?', [resource.id]);
      if (fileRow && fileRow.file_data) {
        const dir = path.dirname(physicalPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        const fileBuf = Buffer.isBuffer(fileRow.file_data) ? fileRow.file_data : Buffer.from(fileRow.file_data);
        const tmpPath = `${physicalPath}.${Date.now()}.tmp`;
        fs.writeFileSync(tmpPath, fileBuf);
        fs.renameSync(tmpPath, physicalPath);
        console.log(`✅ Auto-recovered PDF file from persistent database: ${resource.file_name}`);
        return physicalPath;
      }
    } catch (err) {
      console.warn('Persistent file recovery notice:', err.message);
    } finally {
      inFlightRestores.delete(resource.id);
    }
    return null;
  })();

  inFlightRestores.set(resource.id, restorePromise);
  return restorePromise;
}

async function getCachedResourceMetadata(id) {
  const key = `resource_meta:${id}`;
  const cached = cacheService.get(key);
  if (cached) return cached;
  const resource = await db.get('SELECT * FROM resources WHERE id = ?', [id]);
  if (resource) {
    cacheService.set(key, resource, 5 * 60 * 1000);
  }
  return resource;
}

/**
 * Download Protected PDF File (COMPULSORY: Must be logged-in Student)
 */
async function downloadResource(req, res) {
  try {
    const { id } = req.params;
    const resource = await getCachedResourceMetadata(id);

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    if (!resource.is_available) {
      return res.status(403).json({ success: false, message: 'This resource is temporarily unavailable.' });
    }

    // Update counters asynchronously only for actual GET downloads (not HEAD/Range sub-chunks)
    if (req.method !== 'HEAD' && !req.headers.range) {
      setImmediate(async () => {
        try {
          await db.run('UPDATE resources SET downloads_count = downloads_count + 1 WHERE id = ?', [id]);
          await recordEvent('pdf_download', {
            userId: req.student ? req.student.user_id : 'auth_user',
            resourceId: id,
            req
          });
          cacheService.invalidatePrefix('resources:');
          cacheService.invalidatePrefix('portal_stats');
        } catch (e) {}
      });
    }

    // Serve directly via Cloud CDN (Vercel Blob / R2 / Supabase) if stored in cloud
    if (cloudStorageService.isCloudPath(resource.file_path)) {
      const directUrl = await cloudStorageService.getDirectDeliveryUrl(resource.file_path, {
        inline: false,
        fileName: `${resource.title || 'study-material'}.pdf`
      });
      if (directUrl) {
        res.setHeader('Cache-Control', 'no-store');
        return res.redirect(302, directUrl);
      }
    }

    const physicalPath = await ensurePhysicalFile(resource);

    if (!physicalPath || !fs.existsSync(physicalPath)) {
      if (resource.file_path && resource.file_path.startsWith('http')) {
        return res.redirect(resource.file_path);
      }
      return res.status(404).json({
        success: false,
        message: 'The requested PDF file is not found on the server storage.'
      });
    }

    scheduleLazyCloudMigration(resource, physicalPath);

    return res.sendFile(path.resolve(physicalPath), {
      acceptRanges: true,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(resource.title || 'study-material')}.pdf"`
      }
    });
  } catch (error) {
    console.error('Download error:', error);
    return res.status(500).json({ success: false, message: 'Download failed.' });
  }
}

/**
 * Preview PDF file in browser (Inline viewer with HTTP Byte-Range streaming support)
 */
async function previewResource(req, res) {
  try {
    const { id } = req.params;
    const resource = await getCachedResourceMetadata(id);

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    // Serve directly via Cloud CDN (Vercel Blob / R2 / Supabase) if stored in cloud
    if (cloudStorageService.isCloudPath(resource.file_path)) {
      const directUrl = await cloudStorageService.getDirectDeliveryUrl(resource.file_path, {
        inline: true,
        fileName: `${resource.title || 'document'}.pdf`
      });
      if (directUrl) {
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.redirect(302, directUrl);
      }
    }

    const physicalPath = await ensurePhysicalFile(resource);
    if (!physicalPath || !fs.existsSync(physicalPath)) {
      if (resource.file_path && resource.file_path.startsWith('http')) {
        return res.redirect(resource.file_path);
      }
      return res.status(404).json({ success: false, message: 'PDF document not found on server.' });
    }

    scheduleLazyCloudMigration(resource, physicalPath);

    res.removeHeader('X-Frame-Options');
    return res.sendFile(path.resolve(physicalPath), {
      acceptRanges: true,
      maxAge: 3600 * 1000,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${encodeURIComponent(resource.title || 'document')}.pdf"`,
        'Cross-Origin-Resource-Policy': 'cross-origin',
        'Cache-Control': 'public, max-age=3600'
      }
    });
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
    const cacheKey = `subjects:${year || 'all'}:${department || 'all'}`;
    const cached = cacheService.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=120');
      return res.json(cached);
    }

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
    const payload = { success: true, subjects };

    cacheService.set(cacheKey, payload, 5 * 60 * 1000);
    res.setHeader('Cache-Control', 'public, max-age=120');
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch subjects.' });
  }
}

/**
 * Get all academic years configuration
 */
async function getAcademicYears(req, res) {
  try {
    const cached = cacheService.get('academic_years');
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      return res.json(cached);
    }

    const years = await db.all('SELECT * FROM academic_years WHERE is_active = TRUE ORDER BY year_number ASC');
    const payload = { success: true, years };

    cacheService.set('academic_years', payload, 10 * 60 * 1000);
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch academic years.' });
  }
}

/**
 * Get Public Platform Stats Summary for Home page
 */
async function getPortalStats(req, res) {
  try {
    const cached = cacheService.get('portal_stats');
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=30');
      return res.json(cached);
    }

    const [studentsCount, resourcesCount, downloadsSum, pyqsCount, statsSum] = await Promise.all([
      db.get("SELECT COUNT(*) as count FROM students WHERE account_status = 'active'"),
      db.get('SELECT COUNT(*) as count FROM resources WHERE is_available = TRUE'),
      db.get('SELECT SUM(downloads_count) as total FROM resources'),
      db.get("SELECT COUNT(*) as count FROM resources WHERE category = 'pyq' AND is_available = TRUE"),
      db.get('SELECT SUM(unique_visitors) as visitors, SUM(total_views) as views FROM daily_stats')
    ]);

    const payload = {
      success: true,
      stats: {
        totalStudents: studentsCount ? Number(studentsCount.count) : 0,
        totalResources: resourcesCount ? Number(resourcesCount.count) : 0,
        totalDownloads: (downloadsSum && downloadsSum.total) ? Number(downloadsSum.total) : 0,
        totalPYQs: pyqsCount ? Number(pyqsCount.count) : 0,
        totalVisits: (statsSum && statsSum.views) ? Math.max(1450, Number(statsSum.views) + 1450) : 1450
      }
    };

    cacheService.set('portal_stats', payload, 45000);
    res.setHeader('Cache-Control', 'public, max-age=30');
    return res.json(payload);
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
