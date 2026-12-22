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

  async downloadResourceFile(id, filename = 'document.pdf', onProgress = null, filePath = '') {
    const token = localStorage.getItem('studyhub_student_token');
    if (!token) {
      throw new Error('AUTH_REQUIRED');
    }

    // Fast path: download directly from public Vercel Blob CDN (zero Render 302 round-trips!)
    const directBlobUrl = typeof filePath === 'string' && filePath.startsWith('blob:')
      ? filePath.slice(5)
      : (typeof filePath === 'string' && /^https?:\/\//i.test(filePath) ? filePath : '');

    if (directBlobUrl) {
      try {
        const directRes = await fetch(directBlobUrl);
        if (directRes.ok) {
          const totalLen = parseInt(directRes.headers.get('content-length') || '0', 10);
          let blob;
          if (totalLen > 0 && directRes.body && typeof onProgress === 'function') {
            const reader = directRes.body.getReader();
            const chunks = [];
            let received = 0;
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              chunks.push(value);
              received += value.byteLength;
              onProgress(Math.min(100, Math.round((received / totalLen) * 100)));
            }
            blob = new Blob(chunks, { type: 'application/pdf' });
          } else {
            blob = await directRes.blob();
            if (typeof onProgress === 'function') onProgress(100);
          }

          const downloadUrl = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = downloadUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.URL.revokeObjectURL(downloadUrl);

          this.recordStudentActivity(id, 'download').catch(() => {});
          return;
        }
      } catch (directErr) {
        // Fall back to authenticated backend endpoint below
      }
    }

    const url = `${API_BASE}/resources/${id}/download`;
    const authHeader = { Authorization: `Bearer ${token}` };

    // Probe size & byte-range support first so large PDFs download via 4 parallel streams (~4x faster on Render)
    let totalSize = 0;
    let supportsRanges = false;
    try {
      const headRes = await fetch(url, { method: 'HEAD', headers: authHeader });
      if (!headRes.ok) {
        const err = await headRes.json().catch(() => ({ message: 'Download failed' }));
        throw new Error(err.message || 'Download failed');
      }
      totalSize = parseInt(headRes.headers.get('content-length') || '0', 10);
      supportsRanges = headRes.headers.get('accept-ranges') === 'bytes';
    } catch (headErr) {
      if (headErr.message && headErr.message !== 'Failed to fetch') {
        throw headErr;
      }
    }

    let blob;
    if (supportsRanges && totalSize > 512 * 1024) {
      const chunkSize = 512 * 1024;
      const chunks = [];
      for (let start = 0; start < totalSize; start += chunkSize) {
        chunks.push({ start, end: Math.min(start + chunkSize - 1, totalSize - 1), index: chunks.length });
      }
      const buffers = new Array(chunks.length);
      let loadedBytes = 0;
      let cursor = 0;
      const concurrency = 4;

      const worker = async () => {
        while (cursor < chunks.length) {
          const item = chunks[cursor++];
          const chunkRes = await fetch(url, {
            headers: {
              ...authHeader,
              Range: `bytes=${item.start}-${item.end}`
            }
          });
          if (!chunkRes.ok && chunkRes.status !== 206) {
            throw new Error(`Chunk download failed (HTTP ${chunkRes.status})`);
          }
          const buf = await chunkRes.arrayBuffer();
          buffers[item.index] = buf;
          loadedBytes += buf.byteLength;
          if (typeof onProgress === 'function') {
            onProgress(Math.min(100, Math.round((loadedBytes / totalSize) * 100)));
          }
        }
      };

      await Promise.all(Array.from({ length: Math.min(concurrency, chunks.length) }, worker));
      blob = new Blob(buffers, { type: 'application/pdf' });
    } else {
      const res = await fetch(url, { headers: authHeader });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Download failed' }));
        throw new Error(err.message || 'Download failed');
      }
      blob = await res.blob();
      if (typeof onProgress === 'function') onProgress(100);
    }

    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);

    // Record per-student download history & award study points silently
    this.recordStudentActivity(id, 'download').catch(() => {});
  },

  // Personal Student Dashboard & Activity Tracking
  async getStudentDashboard() {
    const res = await fetch(`${API_BASE}/student/dashboard`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async sendStudyHeartbeat(seconds, keepalive = false) {
    const token = localStorage.getItem('studyhub_student_token');
    if (!token) return { success: false };
    const res = await fetch(`${API_BASE}/student/heartbeat`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ seconds }),
      keepalive
    });
    return handleResponse(res);
  },

  async recordStudentActivity(resourceId, action) {
    const token = localStorage.getItem('studyhub_student_token');
    if (!token || !resourceId) return { success: false };
    const res = await fetch(`${API_BASE}/student/activity`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ resource_id: resourceId, action })
    });
    return handleResponse(res);
  },

  async updateStudyGoal(dailyGoalMinutes) {
    const res = await fetch(`${API_BASE}/student/goal`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ daily_goal_minutes: dailyGoalMinutes })
    });
    return handleResponse(res);
  },

  // AI PDF Summarizer (Gemini + permanent DB caching)
  async getAiStatus() {
    return cachedFetchJson(`${API_BASE}/ai/status`, {}, 60000);
  },

  async getCachedSummaryIds() {
    return cachedFetchJson(`${API_BASE}/ai/cached-ids`, {}, 60000);
  },

  async getResourceSummary(resourceId) {
    const res = await fetch(`${API_BASE}/ai/resources/${resourceId}/summary`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async generateResourceSummary(resourceId) {
    const res = await fetch(`${API_BASE}/ai/resources/${resourceId}/summary`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    responseCache.delete(`${API_BASE}/ai/cached-ids`);
    return handleResponse(res);
  },

  // Unit-Wise AI Quizzes
  async getAvailableQuizzes() {
    return cachedFetchJson(`${API_BASE}/quizzes/available-ids`, {}, 45000);
  },

  async getQuizByResource(resourceId) {
    const res = await fetch(`${API_BASE}/quizzes/resources/${resourceId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async generateStudentQuiz(resourceId, { questionCount = 10, difficulty = 'Mixed', mode = 'default' } = {}) {
    const res = await fetch(`${API_BASE}/quizzes/resources/${resourceId}/generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ questionCount, difficulty, mode })
    });
    responseCache.delete(`${API_BASE}/quizzes/available-ids`);
    return handleResponse(res);
  },

  async submitQuiz(resourceId, answers, customQuizId = null) {
    const res = await fetch(`${API_BASE}/quizzes/resources/${resourceId}/submit`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ answers, ...(customQuizId ? { customQuizId } : {}) })
    });
    return handleResponse(res);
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
