import React, { useState, useEffect } from 'react';
import { useAdminAuth } from './context/AdminAuthContext';
import { adminApi } from './services/adminApi';
import { AlertTriangle } from 'lucide-react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dbHealth, setDbHealth] = useState(null);

  useEffect(() => {
    // Pre-warm Render backend immediately even on login screen so uploads & quizzes are snappy
    adminApi.getHealth()
      .then((res) => setDbHealth(res))
      .catch(() => {});
  }, [isAuthenticated, activeTab]);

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
    <div className="min-h-screen flex text-forest">
      
      {/* Sidebar (Desktop fixed + Mobile drawer) */}
      <AdminSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <AdminHeader
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenMenu={() => setMobileMenuOpen(true)}
        />

        {dbHealth && dbHealth.persistent === false && (
          <div className="mx-4 sm:mx-8 mt-4 p-4 rounded-2xl glass-3d border-terracotta/40 text-forest flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-terracotta">
                Warning: Persistent Cloud Database (Neon PostgreSQL) is NOT connected!
              </p>
              <p className="text-forest/80">
                Server is currently on temporary SQLite storage. Any uploaded files would be lost on server restart.
                {dbHealth.lastPgError ? ` Error: ${dbHealth.lastPgError}` : ' Check DATABASE_URL and DB_TYPE=postgres in Render Environment Variables.'}
              </p>
            </div>
          </div>
        )}

        <main key={activeTab} className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto animate-fadeIn">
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
