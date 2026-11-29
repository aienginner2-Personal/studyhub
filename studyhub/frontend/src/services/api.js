/**
 * StudyHub Frontend API Service Layer
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://studyhub-srqh.onrender.com/api').replace(/\/+$/, '');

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

  // Resource endpoints
  async getResources(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        query.append(key, val);
      }
    });
    const res = await fetch(`${API_BASE}/resources?${query.toString()}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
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
    const res = await fetch(`${API_BASE}/resources/subjects?${query.toString()}`);
    return handleResponse(res);
  },

  async getAcademicYears() {
    const res = await fetch(`${API_BASE}/resources/academic-years`);
    return handleResponse(res);
  },

  async getPortalStats() {
    const res = await fetch(`${API_BASE}/resources/stats`);
    return handleResponse(res);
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
