const environment = require('../config/environment');
const r2StorageService = require('./r2StorageService');

let supabaseBucketReady = false;

function isVercelBlobConfigured() {
  return Boolean(environment.blobReadWriteToken);
}

function isSupabaseStorageConfigured() {
  return Boolean(environment.supabaseUrl && environment.supabaseKey && environment.supabaseBucket);
}

function getActiveProvider() {
  if (isVercelBlobConfigured()) return 'vercel_blob';
  if (r2StorageService.isR2Configured()) return 'cloudflare_r2';
  if (isSupabaseStorageConfigured()) return 'supabase_storage';
  return 'neon_db';
}

function isCloudStorageConfigured() {
  return getActiveProvider() !== 'neon_db';
}

function getProviderLabel(provider = getActiveProvider()) {
  switch (provider) {
    case 'vercel_blob':
      return 'Vercel Blob CDN (1 GB Free, No Card)';
    case 'cloudflare_r2':
      return `Cloudflare R2 CDN (${environment.r2BucketName})`;
    case 'supabase_storage':
      return `Supabase Storage CDN (${environment.supabaseBucket})`;
    default:
      return 'Neon PostgreSQL';
  }
}

function isCloudPath(filePath) {
  if (!filePath || typeof filePath !== 'string') return false;
  return filePath.startsWith('blob:') || filePath.startsWith('r2:') || filePath.startsWith('sb:');
}

function encodeObjectPath(objectKey) {
  return objectKey.split('/').map((s) => encodeURIComponent(s)).join('/');
}

async function ensureSupabaseBucket() {
  if (!isSupabaseStorageConfigured() || supabaseBucketReady) return true;
  const headers = {
    apikey: environment.supabaseKey,
    Authorization: `Bearer ${environment.supabaseKey}`
  };

  try {
    const check = await fetch(`${environment.supabaseUrl}/storage/v1/bucket/${encodeURIComponent(environment.supabaseBucket)}`, { headers });
    if (check.ok) {
      supabaseBucketReady = true;
      return true;
    }

    const create = await fetch(`${environment.supabaseUrl}/storage/v1/bucket`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: environment.supabaseBucket,
        name: environment.supabaseBucket,
        public: true,
        file_size_limit: 52428800,
        allowed_mime_types: ['application/pdf']
      })
    });
    if (create.ok) {
      supabaseBucketReady = true;
      console.log(`✅ Created Supabase public bucket: ${environment.supabaseBucket}`);
      return true;
    }
  } catch (err) {
    console.warn('⚠️ Supabase bucket check notice:', err.message);
  }
  return false;
}

/**
 * Upload PDF buffer to the active cloud storage provider (Vercel Blob, R2, or Supabase Storage).
 */
async function uploadPdf(fileName, buffer, contentType = 'application/pdf') {
  const provider = getActiveProvider();
  const objectKey = `pdfs/${fileName}`;

  if (provider === 'vercel_blob') {
    const { put } = require('@vercel/blob');
    const blob = await put(objectKey, buffer, {
      access: 'public',
      token: environment.blobReadWriteToken,
      contentType: contentType || 'application/pdf',
      addRandomSuffix: false,
      allowOverwrite: true
    });
    return `blob:${blob.url}`;
  }

  if (provider === 'cloudflare_r2') {
    await r2StorageService.uploadPdfBuffer(objectKey, buffer, contentType);
    return `r2:${objectKey}`;
  }

  if (provider === 'supabase_storage') {
    await ensureSupabaseBucket();
    const res = await fetch(
      `${environment.supabaseUrl}/storage/v1/object/${encodeURIComponent(environment.supabaseBucket)}/${encodeObjectPath(objectKey)}`,
      {
        method: 'POST',
        headers: {
          apikey: environment.supabaseKey,
          Authorization: `Bearer ${environment.supabaseKey}`,
          'Content-Type': contentType || 'application/pdf',
          'x-upsert': 'true',
          'cache-control': '31536000'
        },
        body: buffer
      }
    );
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Supabase Storage upload failed (HTTP ${res.status}): ${txt.slice(0, 200)}`);
    }
    return `sb:${objectKey}`;
  }

  throw new Error('No external cloud storage provider is configured.');
}

async function verifyStoredObject(storedPath) {
  if (!storedPath || typeof storedPath !== 'string') return false;

  if (storedPath.startsWith('blob:') && isVercelBlobConfigured()) {
    const { head } = require('@vercel/blob');
    const url = storedPath.slice(5);
    const meta = await head(url, { token: environment.blobReadWriteToken }).catch(() => null);
    return Boolean(meta && meta.size > 0);
  }

  if (storedPath.startsWith('r2:') && r2StorageService.isR2Configured()) {
    return r2StorageService.objectExists(storedPath.slice(3));
  }

  if (storedPath.startsWith('sb:') && isSupabaseStorageConfigured()) {
    const objectKey = storedPath.slice(3);
    const publicUrl = `${environment.supabaseUrl}/storage/v1/object/public/${encodeURIComponent(environment.supabaseBucket)}/${encodeObjectPath(objectKey)}`;
    const res = await fetch(publicUrl, { method: 'HEAD' }).catch(() => null);
    return Boolean(res && res.ok);
  }

  return false;
}

async function deleteStoredObject(storedPath) {
  if (!storedPath || typeof storedPath !== 'string') return false;

  try {
    if (storedPath.startsWith('blob:') && isVercelBlobConfigured()) {
      const { del } = require('@vercel/blob');
      await del(storedPath.slice(5), { token: environment.blobReadWriteToken });
      return true;
    }

    if (storedPath.startsWith('r2:') && r2StorageService.isR2Configured()) {
      return r2StorageService.deletePdfObject(storedPath.slice(3));
    }

    if (storedPath.startsWith('sb:') && isSupabaseStorageConfigured()) {
      const objectKey = storedPath.slice(3);
      await fetch(`${environment.supabaseUrl}/storage/v1/object/${encodeURIComponent(environment.supabaseBucket)}`, {
        method: 'DELETE',
        headers: {
          apikey: environment.supabaseKey,
          Authorization: `Bearer ${environment.supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prefixes: [objectKey] })
      });
      return true;
    }
  } catch (err) {
    console.warn('⚠️ Cloud storage delete notice:', err.message);
  }
  return false;
}

/**
 * Resolve a direct fast CDN URL for preview or download (or null if stored in Neon DB)
 */
async function getDirectDeliveryUrl(storedPath, { inline = true, fileName = 'document.pdf' } = {}) {
  if (!storedPath || typeof storedPath !== 'string') return null;

  if (storedPath.startsWith('blob:')) {
    const blobUrl = storedPath.slice(5);
    if (inline) return blobUrl;
    const { getDownloadUrl } = require('@vercel/blob');
    return getDownloadUrl(blobUrl);
  }

  if (storedPath.startsWith('r2:') && r2StorageService.isR2Configured()) {
    await r2StorageService.ensureCorsConfigured();
    return r2StorageService.getPresignedGetUrl(storedPath.slice(3), { inline, fileName });
  }

  if (storedPath.startsWith('sb:') && isSupabaseStorageConfigured()) {
    const objectKey = storedPath.slice(3);
    const base = `${environment.supabaseUrl}/storage/v1/object/public/${encodeURIComponent(environment.supabaseBucket)}/${encodeObjectPath(objectKey)}`;
    return inline ? base : `${base}?download=${encodeURIComponent(fileName || 'document.pdf')}`;
  }

  return null;
}

module.exports = {
  isVercelBlobConfigured,
  isSupabaseStorageConfigured,
  isCloudStorageConfigured,
  getActiveProvider,
  getProviderLabel,
  isCloudPath,
  uploadPdf,
  verifyStoredObject,
  deleteStoredObject,
  getDirectDeliveryUrl
};
