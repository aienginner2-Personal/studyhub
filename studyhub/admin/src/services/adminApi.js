/**
 * StudyHub Admin API Service Layer
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://studyhub-srqh.onrender.com/api').replace(/\/+$/, '');

function getAdminHeaders(isFormData = false) {
  const token = localStorage.getItem('studyhub_admin_token');
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function handleResponse(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error(`Server is waking up on Render (HTTP ${res.status}). Please wait 15 seconds and click again!`);
    }
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}: Backend URL is unreachable or invalid.`);
    }
    throw new Error('Invalid response from server.');
  }
}

export const adminApi = {
  // Admin Authentication
  async login(username, password) {
    const res = await fetch(`${API_BASE}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    return handleResponse(res);
  },

  async getProfile() {
    const res = await fetch(`${API_BASE}/auth/admin/profile`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  // Dashboard Overview
  async getDashboardOverview() {
    const res = await fetch(`${API_BASE}/admin/dashboard/overview`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  // Student Management
  async getStudents(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/admin/students?${query}`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  async updateStudentStatus(id, status) {
    const res = await fetch(`${API_BASE}/admin/students/${id}/status`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ status })
    });
    return handleResponse(res);
  },

  async deleteStudent(id) {
    const res = await fetch(`${API_BASE}/admin/students/${id}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  // Resource Management
  async getResources(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        query.append(key, val);
      }
    });
    const res = await fetch(`${API_BASE}/resources?${query.toString()}`);
    return handleResponse(res);
  },

  async createResource(formData) {
    const res = await fetch(`${API_BASE}/admin/resources`, {
      method: 'POST',
      headers: getAdminHeaders(true),
      body: formData
    });
    return handleResponse(res);
  },

  async updateResource(id, data) {
    const res = await fetch(`${API_BASE}/admin/resources/${id}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  async replaceResourceFile(id, formData) {
    const res = await fetch(`${API_BASE}/admin/resources/${id}/replace-file`, {
      method: 'POST',
      headers: getAdminHeaders(true),
      body: formData
    });
    return handleResponse(res);
  },

  async deleteResource(id) {
    const res = await fetch(`${API_BASE}/admin/resources/${id}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  // Subject Management
  async getSubjects(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/resources/subjects?${query}`);
    return handleResponse(res);
  },

  async createSubject(data) {
    const res = await fetch(`${API_BASE}/admin/subjects`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  async updateSubject(id, data) {
    const res = await fetch(`${API_BASE}/admin/subjects/${id}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  async deleteSubject(id) {
    const res = await fetch(`${API_BASE}/admin/subjects/${id}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  // Feedback & Google Sheets
  async getFeedback(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/admin/feedback?${query}`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  async triggerSheetsSync() {
    const res = await fetch(`${API_BASE}/admin/feedback/sync-sheets`, {
      method: 'POST',
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  exportFeedbackCsvUrl() {
    return `${API_BASE}/admin/feedback/export`;
  },

  // Analytics
  async getAnalytics() {
    const res = await fetch(`${API_BASE}/admin/analytics`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  // Security
  async changePassword(current_password, new_password, confirm_password) {
    const res = await fetch(`${API_BASE}/admin/change-password`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({ current_password, new_password, confirm_password })
    });
    return handleResponse(res);
  },

  async updateProfile(profileData) {
    const res = await fetch(`${API_BASE}/admin/profile`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(profileData)
    });
    return handleResponse(res);
  },

  async getHealth() {
    const res = await fetch(`${API_BASE}/health`);
    return handleResponse(res);
  },

  async getStorageStatus() {
    const res = await fetch(`${API_BASE}/admin/storage/status`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  async migrateNeonToR2() {
    const res = await fetch(`${API_BASE}/admin/storage/migrate-r2`, {
      method: 'POST',
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  // Unit-Wise AI Quiz Management
  async getQuizzes() {
    const res = await fetch(`${API_BASE}/admin/quizzes`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  async getQuizByResource(resourceId) {
    const res = await fetch(`${API_BASE}/admin/quizzes/resources/${resourceId}`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  async generateQuiz(resourceId, questionCount = 10, difficulty = 'Mixed') {
    const res = await fetch(`${API_BASE}/admin/quizzes/resources/${resourceId}/generate`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({ questionCount, difficulty })
    });
    return handleResponse(res);
  },

  async updateQuiz(resourceId, payload) {
    const res = await fetch(`${API_BASE}/admin/quizzes/resources/${resourceId}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  async deleteQuiz(resourceId) {
    const res = await fetch(`${API_BASE}/admin/quizzes/resources/${resourceId}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  }
};
