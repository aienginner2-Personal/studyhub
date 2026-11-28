/**
 * End-to-End Automated API Verification Test Suite
 * Tests all authentication, resource, feedback, and admin endpoints
 */
const http = require('http');

async function runTests() {
  console.log('🧪 Starting StudyHub End-to-End API Verification...');
  
  // Start server programmatically
  const app = require('../src/server');
  
  // Wait 1 second for database initialization
  await new Promise(r => setTimeout(r, 1000));

  const BASE_URL = 'http://localhost:5000/api';

  async function request(path, options = {}) {
    const url = `${BASE_URL}${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, ok: res.ok, data };
  }

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // 1. Health Check
    console.log('\n1. Health Check:');
    const health = await request('/health');
    assert(health.status === 200 && health.data.status === 'healthy', 'GET /api/health returns healthy');

    // 2. Public Resources Listing
    console.log('\n2. Public Resources & Stats:');
    const resources = await request('/resources');
    assert(resources.status === 200 && resources.data.count >= 9, `GET /api/resources returns seeded resources (count: ${resources.data.count})`);

    const stats = await request('/resources/stats');
    assert(stats.status === 200 && stats.data.stats.totalStudents >= 3, `GET /api/resources/stats returns counts (students: ${stats.data.stats.totalStudents})`);

    const subjects = await request('/resources/subjects');
    assert(subjects.status === 200 && subjects.data.subjects.length >= 15, `GET /api/resources/subjects returns curriculum courses (count: ${subjects.data.subjects.length})`);

    // 3. Student Registration & Login Flow
    console.log('\n3. Student Authentication Flow:');
    const testUserId = 'test_student_' + Date.now();
    const testRegNo = 'REG' + Date.now().toString().slice(-6);

    const registerRes = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name: 'Test Student',
        registration_number: testRegNo,
        user_id: testUserId,
        password: 'Password123',
        confirm_password: 'Password123',
        department: 'CSE Core',
        year: 2,
        security_question: 'What is your high school name?',
        security_answer: 'Delhi Public School'
      })
    });
    assert(registerRes.status === 201 && registerRes.data.token, 'POST /api/auth/register creates new student and returns JWT');

    const studentToken = registerRes.data.token;

    // Student Profile
    const profileRes = await request('/auth/profile', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(profileRes.status === 200 && profileRes.data.student.user_id === testUserId, 'GET /api/auth/profile retrieves authenticated student data');

    // Student Login
    const loginRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        user_id: testUserId,
        password: 'Password123'
      })
    });
    assert(loginRes.status === 200 && loginRes.data.token, 'POST /api/auth/login succeeds with valid credentials');

    // 4. Protected PDF Download Authentication Enforcement
    console.log('\n4. Protected Resource Download Enforcement:');
    const firstResId = resources.data.resources[0].id;

    // Try download without token (Should fail with 401)
    const unauthorizedRes = await fetch(`${BASE_URL}/resources/${firstResId}/download`);
    assert(unauthorizedRes.status === 401, 'GET /api/resources/:id/download without token blocked with HTTP 401');

    // Try download with valid token (Should succeed with 200)
    const authorizedRes = await fetch(`${BASE_URL}/resources/${firstResId}/download`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(authorizedRes.status === 200 && authorizedRes.headers.get('content-type') === 'application/pdf', 'GET /api/resources/:id/download with student JWT delivers PDF stream');

    // 5. Feedback Submission Flow
    console.log('\n5. Feedback Submission Flow:');
    const feedbackRes = await request('/feedback', {
      method: 'POST',
      body: JSON.stringify({
        student_name: 'Automated Tester',
        registration_number: testRegNo,
        email: 'tester@studyhub.edu',
        category: 'Website UI/UX',
        rating: 5,
        message: 'The website performance is blazing fast and the interface is clean!'
      })
    });
    assert(feedbackRes.status === 201 && feedbackRes.data.feedbackId, 'POST /api/feedback saves to database and handles sheets sync');

    // 6. Admin Authentication & Management Flow
    console.log('\n6. Admin Authentication & Dashboard Flow:');
    const adminLoginRes = await request('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'admin',
        password: 'AdminPassword123'
      })
    });
    assert(adminLoginRes.status === 200 && adminLoginRes.data.token, 'POST /api/auth/admin/login issues admin JWT token');

    const adminToken = adminLoginRes.data.token;

    // Student token attempting admin route (Should fail with 401/403)
    const breachAttempt = await request('/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(breachAttempt.status === 401 || breachAttempt.status === 403, 'Student JWT cannot access /api/admin/* (Proper role segregation)');

    // Admin Overview
    const adminOverview = await request('/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(adminOverview.status === 200 && adminOverview.data.metrics.totalStudents >= 3, 'GET /api/admin/dashboard/overview returns dashboard metrics');

    // Admin Student List
    const adminStudents = await request('/admin/students', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(adminStudents.status === 200 && adminStudents.data.students.length >= 4, `GET /api/admin/students returns student roster (count: ${adminStudents.data.students.length})`);

    // Admin Feedback List
    const adminFeedback = await request('/admin/feedback', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(adminFeedback.status === 200 && adminFeedback.data.feedback.length >= 4, `GET /api/admin/feedback returns submitted reviews`);

    // Admin Analytics
    const adminAnalytics = await request('/admin/analytics', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(adminAnalytics.status === 200 && adminAnalytics.data.analytics.dailyTrend.length > 0, 'GET /api/admin/analytics returns analytics trend dataset');

    console.log('\n========================================================');
    console.log(`🎉 TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
    console.log('========================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
