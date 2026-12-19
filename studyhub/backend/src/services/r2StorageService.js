const crypto = require('crypto');
const environment = require('../config/environment');

let corsInitialized = false;

function isR2Configured() {
  return Boolean(
    environment.r2AccountId &&
    environment.r2AccessKeyId &&
    environment.r2SecretAccessKey &&
    environment.r2BucketName
  );
}

function getR2EndpointHost() {
  return `${environment.r2AccountId}.r2.cloudflarestorage.com`;
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function getSigningKey(secretKey, dateStamp, region = 'auto', service = 's3') {
  const kDate = hmacSha256('AWS4' + secretKey, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, 'aws4_request');
}

function encodeS3Path(objectKey) {
  return objectKey
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function formatAmzDate(date = new Date()) {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8)
  };
}

/**
 * Execute an AWS SigV4 signed HTTP request against Cloudflare R2 S3 API
 */
async function signedR2Fetch(method, canonicalPath, { queryString = '', headers = {}, body = '' } = {}) {
  if (!isR2Configured()) {
    throw new Error('Cloudflare R2 credentials are not configured.');
  }

  const host = getR2EndpointHost();
  const { amzDate, dateStamp } = formatAmzDate();
  const payloadHash = sha256Hex(body || '');

  const signHeaders = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]))
  };

  const sortedHeaderKeys = Object.keys(signHeaders).sort();
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${signHeaders[k].trim()}\n`).join('');
  const signedHeadersList = sortedHeaderKeys.join(';');

  const canonicalRequest = [
    method.toUpperCase(),
    canonicalPath,
    queryString,
    canonicalHeaders,
    signedHeadersList,
    payloadHash
  ].join('\n');

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest)
  ].join('\n');

  const signingKey = getSigningKey(environment.r2SecretAccessKey, dateStamp);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  const authorization = `AWS4-HMAC-SHA256 Credential=${environment.r2AccessKeyId}/${credentialScope}, SignedHeaders=${signedHeadersList}, Signature=${signature}`;

  const url = `https://${host}${canonicalPath}${queryString ? `?${queryString}` : ''}`;
  return fetch(url, {
    method,
    headers: {
      ...signHeaders,
      Authorization: authorization
    },
    ...(method !== 'GET' && method !== 'HEAD' ? { body } : {})
  });
}

/**
 * Configure CORS on the Cloudflare R2 bucket automatically so browser Range & PDF.js requests succeed.
 */
async function ensureCorsConfigured() {
  if (!isR2Configured() || corsInitialized) return true;

  const corsXml = [
    '<CORSConfiguration>',
    '  <CORSRule>',
    '    <AllowedOrigin>*</AllowedOrigin>',
    '    <AllowedMethod>GET</AllowedMethod>',
    '    <AllowedMethod>HEAD</AllowedMethod>',
    '    <AllowedHeader>*</AllowedHeader>',
    '    <ExposeHeader>Content-Length</ExposeHeader>',
    '    <ExposeHeader>Content-Range</ExposeHeader>',
    '    <ExposeHeader>Accept-Ranges</ExposeHeader>',
    '    <ExposeHeader>Content-Disposition</ExposeHeader>',
    '    <MaxAgeSeconds>3600</MaxAgeSeconds>',
    '  </CORSRule>',
    '</CORSConfiguration>'
  ].join('\n');

  const contentMd5 = crypto.createHash('md5').update(corsXml).digest('base64');
  const canonicalPath = `/${encodeURIComponent(environment.r2BucketName)}`;

  try {
    const res = await signedR2Fetch('PUT', canonicalPath, {
      queryString: 'cors=',
      headers: {
        'content-type': 'application/xml',
        'content-md5': contentMd5
      },
      body: corsXml
    });

    if (res.ok) {
      corsInitialized = true;
      console.log('✅ Cloudflare R2 bucket CORS policy configured.');
      return true;
    } else {
      const errTxt = await res.text().catch(() => '');
      console.warn('⚠️ Cloudflare R2 CORS config notice:', res.status, errTxt.slice(0, 200));
    }
  } catch (err) {
    console.warn('⚠️ Cloudflare R2 CORS setup notice:', err.message);
  }
  return false;
}

/**
 * Upload a PDF buffer to Cloudflare R2
 */
async function uploadPdfBuffer(objectKey, buffer, contentType = 'application/pdf') {
  await ensureCorsConfigured();
  const canonicalPath = `/${encodeURIComponent(environment.r2BucketName)}/${encodeS3Path(objectKey)}`;
  const res = await signedR2Fetch('PUT', canonicalPath, {
    headers: {
      'content-type': contentType || 'application/pdf',
      'cache-control': 'public, max-age=31536000'
    },
    body: buffer
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`R2 upload failed (HTTP ${res.status}): ${errText.slice(0, 200)}`);
  }

  return objectKey;
}

/**
 * Check if an object exists in Cloudflare R2
 */
async function objectExists(objectKey) {
  if (!isR2Configured() || !objectKey) return false;
  const canonicalPath = `/${encodeURIComponent(environment.r2BucketName)}/${encodeS3Path(objectKey)}`;
  try {
    const res = await signedR2Fetch('HEAD', canonicalPath);
    return res.ok;
  } catch (e) {
    return false;
  }
}

/**
 * Delete an object from Cloudflare R2
 */
async function deletePdfObject(objectKey) {
  if (!isR2Configured() || !objectKey) return false;
  const canonicalPath = `/${encodeURIComponent(environment.r2BucketName)}/${encodeS3Path(objectKey)}`;
  try {
    const res = await signedR2Fetch('DELETE', canonicalPath);
    return res.ok || res.status === 204 || res.status === 404;
  } catch (err) {
    console.warn('⚠️ R2 delete notice:', err.message);
    return false;
  }
}

/**
 * Generate a fast direct URL (Public r2.dev CDN if configured, or AWS SigV4 Presigned URL)
 */
function getPresignedGetUrl(objectKey, { inline = true, fileName = 'document.pdf', expiresInSeconds = 3600 } = {}) {
  if (!isR2Configured()) return null;

  // If user configured a public R2 CDN domain (pub-xxxx.r2.dev) and wants inline preview,
  // direct CDN URLs allow Cloudflare edge caching for 1-2s loading!
  if (inline && environment.r2PublicUrl) {
    return `${environment.r2PublicUrl}/${encodeS3Path(objectKey)}`;
  }

  const host = getR2EndpointHost();
  const canonicalPath = `/${encodeURIComponent(environment.r2BucketName)}/${encodeS3Path(objectKey)}`;
  const { amzDate, dateStamp } = formatAmzDate();
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const credential = `${environment.r2AccessKeyId}/${credentialScope}`;

  const dispositionType = inline ? 'inline' : 'attachment';
  const safeFile = encodeURIComponent(fileName || 'document.pdf');

  const queryParams = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': credential,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expiresInSeconds),
    'X-Amz-SignedHeaders': 'host',
    'response-content-disposition': `${dispositionType}; filename="${safeFile}"`,
    'response-content-type': 'application/pdf'
  };

  const canonicalQuery = Object.keys(queryParams)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(queryParams[k])}`)
    .join('&');

  const canonicalRequest = [
    'GET',
    canonicalPath,
    canonicalQuery,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD'
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest)
  ].join('\n');

  const signingKey = getSigningKey(environment.r2SecretAccessKey, dateStamp);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  return `https://${host}${canonicalPath}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

function extractR2Key(filePath) {
  if (!filePath || typeof filePath !== 'string') return null;
  if (filePath.startsWith('r2:')) {
    return filePath.slice(3);
  }
  return null;
}

module.exports = {
  isR2Configured,
  ensureCorsConfigured,
  uploadPdfBuffer,
  objectExists,
  deletePdfObject,
  getPresignedGetUrl,
  extractR2Key
};
