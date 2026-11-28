/**
 * StudyHub Admin API Service Layer
 */

const API_BASE = '/api';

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

export const adminApi = {
  // Admin Authentication
  async login(username, password) {
    const res = await fetch(`${API_BASE}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    return res.json();
  },

  async getProfile() {
    const res = await fetch(`${API_BASE}/auth/admin/profile`, {
      headers: getAdminHeaders()
    });
    return res.json();
  },

  // Dashboard Overview
  async getDashboardOverview() {
    const res = await fetch(`${API_BASE}/admin/dashboard/overview`, {
      headers: getAdminHeaders()
    });
    return res.json();
  },

  // Student Management
  async getStudents(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/admin/students?${query}`, {
      headers: getAdminHeaders()
    });
    return res.json();
  },

  async updateStudentStatus(id, status) {
    const res = await fetch(`${API_BASE}/admin/students/${id}/status`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ status })
    });
    return res.json();
  },

  async deleteStudent(id) {
    const res = await fetch(`${API_BASE}/admin/students/${id}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return res.json();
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
    return res.json();
  },

  async createResource(formData) {
    const res = await fetch(`${API_BASE}/admin/resources`, {
      method: 'POST',
      headers: getAdminHeaders(true),
      body: formData
    });
    return res.json();
  },

  async updateResource(id, data) {
    const res = await fetch(`${API_BASE}/admin/resources/${id}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async replaceResourceFile(id, formData) {
    const res = await fetch(`${API_BASE}/admin/resources/${id}/replace-file`, {
      method: 'POST',
      headers: getAdminHeaders(true),
      body: formData
    });
    return res.json();
  },

  async deleteResource(id) {
    const res = await fetch(`${API_BASE}/admin/resources/${id}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return res.json();
  },

  // Subject Management
  async getSubjects(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/resources/subjects?${query}`);
    return res.json();
  },

  async createSubject(data) {
    const res = await fetch(`${API_BASE}/admin/subjects`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async updateSubject(id, data) {
    const res = await fetch(`${API_BASE}/admin/subjects/${id}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async deleteSubject(id) {
    const res = await fetch(`${API_BASE}/admin/subjects/${id}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return res.json();
  },

  // Feedback & Google Sheets
  async getFeedback(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/admin/feedback?${query}`, {
      headers: getAdminHeaders()
    });
    return res.json();
  },

  async triggerSheetsSync() {
    const res = await fetch(`${API_BASE}/admin/feedback/sync-sheets`, {
      method: 'POST',
      headers: getAdminHeaders()
    });
    return res.json();
  },

  exportFeedbackCsvUrl() {
    return `${API_BASE}/admin/feedback/export`;
  },

  // Analytics
  async getAnalytics() {
    const res = await fetch(`${API_BASE}/admin/analytics`, {
      headers: getAdminHeaders()
    });
    return res.json();
  },

  // Security
  async changePassword(current_password, new_password, confirm_password) {
    const res = await fetch(`${API_BASE}/admin/change-password`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({ current_password, new_password, confirm_password })
    });
    return res.json();
  },

  async updateProfile(profileData) {
    const res = await fetch(`${API_BASE}/admin/profile`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(profileData)
    });
    return res.json();
  }
};
