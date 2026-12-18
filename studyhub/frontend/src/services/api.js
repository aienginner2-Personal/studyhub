/**
 * StudyHub Frontend API Service Layer
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://studyhub-srqh.onrender.com/api').replace(/\/+$/, '');

// Short-lived client cache + in-flight request deduplication for snappy page transitions
const responseCache = new Map();
const inFlightRequests = new Map();

async function cachedFetchJson(url, options = {}, ttlMs = 30000) {
  const cached = responseCache.get(url);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }
  if (inFlightRequests.has(url)) {
    return inFlightRequests.get(url);
  }
  const reqPromise = (async () => {
    try {
      const res = await fetch(url, options);
      const data = await handleResponse(res);
      if (data && data.success) {
        responseCache.set(url, { data, expiresAt: Date.now() + ttlMs });
      }
      return data;
    } finally {
      inFlightRequests.delete(url);
    }
  })();
  inFlightRequests.set(url, reqPromise);
  return reqPromise;
}

function getAuthHeaders() {
  const token = localStorage.getItem('studyhub_student_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

async function handleResponse(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}: Backend URL is unreachable or invalid.`);
    }
    throw new Error('Invalid response from server.');
  }
}

export const api = {
  // Auth endpoints
  async login(userId, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, password })
    });
    return handleResponse(res);
  },

  async register(data) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  async getProfile() {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async forgotPassword(data) {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  // Pre-warm backend silently on app start
  prewarmBackend() {
    fetch(`${API_BASE}/health`).catch(() => {});
  },

  // Resource endpoints
  async getResources(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        query.append(key, val);
      }
    });
    const url = `${API_BASE}/resources?${query.toString()}`;
    return cachedFetchJson(url, { headers: getAuthHeaders() }, 30000);
  },

  async getResourceById(id) {
    const res = await fetch(`${API_BASE}/resources/${id}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async getSubjects(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        query.append(key, val);
      }
    });
    const url = `${API_BASE}/resources/subjects?${query.toString()}`;
    return cachedFetchJson(url, {}, 120000);
  },

  async getAcademicYears() {
    return cachedFetchJson(`${API_BASE}/resources/academic-years`, {}, 300000);
  },

  async getPortalStats() {
    return cachedFetchJson(`${API_BASE}/resources/stats`, {}, 30000);
  },

  // Protected PDF Download URL
  getDownloadUrl(id) {
    const token = localStorage.getItem('studyhub_student_token');
    return `${API_BASE}/resources/${id}/download?token=${token || ''}`;
  },

  async downloadResourceFile(id, filename = 'document.pdf') {
    const token = localStorage.getItem('studyhub_student_token');
    if (!token) {
      throw new Error('AUTH_REQUIRED');
    }

    const res = await fetch(`${API_BASE}/resources/${id}/download`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Download failed' }));
      throw new Error(err.message || 'Download failed');
    }

    const blob = await res.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  // Feedback Submission
  async submitFeedback(feedbackData) {
    const res = await fetch(`${API_BASE}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(feedbackData)
    });
    return handleResponse(res);
  }
};
