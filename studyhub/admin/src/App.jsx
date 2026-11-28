import React, { useState } from 'react';
import { useAdminAuth } from './context/AdminAuthContext';
import AdminSidebar from './components/AdminSidebar';
import AdminHeader from './components/AdminHeader';

// Admin Pages
import AdminLoginPage from './pages/AdminLoginPage';
import OverviewPage from './pages/OverviewPage';
import StudentManagementPage from './pages/StudentManagementPage';
import ResourceManagementPage from './pages/ResourceManagementPage';
import SubjectManagementPage from './pages/SubjectManagementPage';
import FeedbackManagementPage from './pages/FeedbackManagementPage';
import AnalyticsPage from './pages/AnalyticsPage';

export default function App() {
  const { isAuthenticated, isLoading } = useAdminAuth();
  const [activeTab, setActiveTab] = useState('overview');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-alabaster flex items-center justify-center text-forest">
        <div className="text-center space-y-2">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent"></div>
          <p className="text-xs font-semibold">Verifying Administrator Session...</p>
        </div>
      </div>
    );
  }

  // If not logged in as admin, render Login Page
  if (!isAuthenticated) {
    return <AdminLoginPage />;
  }

  const getPageMeta = () => {
    switch (activeTab) {
      case 'overview':
        return { title: 'Dashboard Overview', subtitle: 'Platform usage metrics and key performance indicators.' };
      case 'students':
        return { title: 'Student Management', subtitle: 'Review student registrations, statuses, and login counts.' };
      case 'resources':
        return { title: 'Study Resource Management', subtitle: 'Upload, modify, and publish course notes and PYQs.' };
      case 'subjects':
        return { title: 'Curriculum & Subjects', subtitle: 'Add or modify academic years, branches, and course codes.' };
      case 'feedback':
        return { title: 'Feedback & Google Sheets', subtitle: 'Review submissions and synchronize rows with Google Sheets.' };
      case 'analytics':
        return { title: 'Usage Analytics & Trends', subtitle: 'Visitor charts, downloads over time, and subject breakdowns.' };
      default:
        return { title: 'Admin Console', subtitle: '' };
    }
  };

  const meta = getPageMeta();

  return (
    <div className="min-h-screen flex bg-alabaster text-forest">
      
      {/* Fixed Sidebar */}
      <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <AdminHeader title={meta.title} subtitle={meta.subtitle} />

        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && <OverviewPage onNavigate={setActiveTab} />}
          {activeTab === 'students' && <StudentManagementPage />}
          {activeTab === 'resources' && <ResourceManagementPage />}
          {activeTab === 'subjects' && <SubjectManagementPage />}
          {activeTab === 'feedback' && <FeedbackManagementPage />}
          {activeTab === 'analytics' && <AnalyticsPage />}
        </main>
      </div>

    </div>
  );
}
