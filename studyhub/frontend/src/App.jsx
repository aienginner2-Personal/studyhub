import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import PdfViewerModal, { preloadPdfJs } from './components/PdfViewerModal';
import AiSummaryModal from './components/AiSummaryModal';
import QuizModal from './components/QuizModal';
import { api } from './services/api';
import { useAuth } from './context/AuthContext';

// Pages
import HomePage from './pages/HomePage';
import ResourcesPage from './pages/ResourcesPage';
import PyqsPage from './pages/PyqsPage';
import FeedbackPage from './pages/FeedbackPage';
import AboutPage from './pages/AboutPage';
import StudentLoginPage from './pages/StudentLoginPage';
import StudentDashboardPage from './pages/StudentDashboardPage';

export default function App() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  // Read initial page from URL query e.g. /?page=resources
  const [currentPage, setCurrentPage] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('page') || 'home';
  });
  const [loginTab, setLoginTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tab') || 'login';
  });

  // PDF Preview & AI Summary Modal State
  const [previewResource, setPreviewResource] = useState(null);
  const [summaryResource, setSummaryResource] = useState(null);
  const [quizResource, setQuizResource] = useState(null);
  const [quizRefreshKey, setQuizRefreshKey] = useState(0);

  // Pre-warm backend, softly preload PDF.js on idle, and sync history popstate
  useEffect(() => {
    api.prewarmBackend();
    const preloadTimer = setTimeout(() => {
      preloadPdfJs().catch(() => {});
    }, 1500);
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setCurrentPage(params.get('page') || 'home');
      setLoginTab(params.get('tab') || 'login');
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      clearTimeout(preloadTimer);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const navigateTo = (pageId, extraParams = {}) => {
    setCurrentPage(pageId);
    if (extraParams.tab) {
      setLoginTab(extraParams.tab);
    }
    const url = new URL(window.location.href);
    url.searchParams.set('page', pageId);
    if (extraParams.tab) {
      url.searchParams.set('tab', extraParams.tab);
    } else {
      url.searchParams.delete('tab');
    }
    window.history.pushState({}, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-forest">
      
      {/* Top Navigation */}
      <Navbar currentPage={currentPage} onNavigate={navigateTo} />

      {/* Main Page Body with Smooth Page Transitions */}
      <main key={currentPage} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 animate-fadeIn">
        {currentPage === 'home' && (
          <HomePage 
            onSelectResource={(res) => setPreviewResource(res)} 
            onNavigate={navigateTo} 
          />
        )}
        {currentPage === 'resources' && (
          <ResourcesPage
            quizRefreshKey={quizRefreshKey}
            onSelectResource={(res) => setPreviewResource(res)}
            onOpenSummary={(res) => setSummaryResource(res)}
            onOpenQuiz={(res) => setQuizResource(res)}
          />
        )}
        {currentPage === 'pyqs' && (
          <PyqsPage
            onSelectResource={(res) => setPreviewResource(res)}
            onOpenSummary={(res) => setSummaryResource(res)}
            onOpenQuiz={(res) => setQuizResource(res)}
          />
        )}
        {currentPage === 'feedback' && (
          <FeedbackPage />
        )}
        {currentPage === 'about' && (
          <AboutPage />
        )}
        {currentPage === 'login' && (
          <StudentLoginPage initialTab={loginTab} onNavigate={navigateTo} />
        )}
        {currentPage === 'dashboard' && (
          authLoading ? (
            <div className="py-16 text-center text-sm text-forest/65">Loading session...</div>
          ) : isAuthenticated ? (
            <StudentDashboardPage
              onSelectResource={(res) => setPreviewResource(res)}
              onOpenSummary={(res) => setSummaryResource(res)}
              onOpenQuiz={(res) => setQuizResource(res)}
              onNavigate={navigateTo}
            />
          ) : (
            <StudentLoginPage initialTab="login" onNavigate={navigateTo} />
          )
        )}
      </main>

      {/* Persistent Footer */}
      <Footer />

      {/* Global Modals */}
      <AuthModal />
      
      {previewResource && (
        <PdfViewerModal
          resource={previewResource}
          onClose={() => setPreviewResource(null)}
          onOpenSummary={(res) => {
            setPreviewResource(null);
            setSummaryResource(res);
          }}
          onOpenQuiz={(res) => {
            setPreviewResource(null);
            setQuizResource(res);
          }}
        />
      )}

      {summaryResource && (
        <AiSummaryModal
          resource={summaryResource}
          onClose={() => setSummaryResource(null)}
          onOpenPdf={(res) => {
            setSummaryResource(null);
            setPreviewResource(res);
          }}
        />
      )}

      {quizResource && (
        <QuizModal
          resource={quizResource}
          onClose={() => setQuizResource(null)}
          onOpenPdf={(res) => {
            setQuizResource(null);
            setPreviewResource(res);
          }}
          onQuizGenerated={() => setQuizRefreshKey((k) => k + 1)}
        />
      )}

    </div>
  );
}
