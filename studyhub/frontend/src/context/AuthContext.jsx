import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('studyhub_student_token'));
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'register' | 'forgot'
  const [authPromptMessage, setAuthPromptMessage] = useState('');
  const [sessionStudySeconds, setSessionStudySeconds] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);

  const unsyncedSecondsRef = useRef(0);
  const lastInteractionRef = useRef(Date.now());

  // Validate existing token on mount
  useEffect(() => {
    async function loadStudentProfile() {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await api.getProfile();
        if (res.success && res.student) {
          setStudent(res.student);
        } else {
          logout();
        }
      } catch (err) {
        logout();
      } finally {
        setIsLoading(false);
      }
    }

    loadStudentProfile();
  }, [token]);

  const flushStudyTime = useCallback((keepalive = false) => {
    const pending = unsyncedSecondsRef.current;
    if (!token || !student || pending < 5) return;
    unsyncedSecondsRef.current = 0;
    const chunk = Math.min(120, pending);
    api.sendStudyHeartbeat(chunk, keepalive).catch(() => {
      // Restore unsynced time if non-unload network hiccup happened
      if (!keepalive) {
        unsyncedSecondsRef.current += chunk;
      }
    });
  }, [token, student]);

  // Active Study Timer: tracks visible, non-idle seconds & syncs every 60s
  useEffect(() => {
    if (!token || !student) {
      setSessionStudySeconds(0);
      setIsTimerActive(false);
      unsyncedSecondsRef.current = 0;
      return;
    }

    lastInteractionRef.current = Date.now();
    const markActivity = () => {
      lastInteractionRef.current = Date.now();
    };

    const activityEvents = ['mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    activityEvents.forEach((evt) => window.addEventListener(evt, markActivity, { passive: true }));

    const tickInterval = setInterval(() => {
      const visible = typeof document === 'undefined' ? true : document.visibilityState === 'visible';
      const activeRecently = Date.now() - lastInteractionRef.current < 3 * 60 * 1000;
      const counting = visible && activeRecently;

      setIsTimerActive(counting);
      if (counting) {
        setSessionStudySeconds((prev) => prev + 1);
        unsyncedSecondsRef.current += 1;

        if (unsyncedSecondsRef.current >= 60) {
          flushStudyTime(false);
        }
      }
    }, 1000);

    const handleVisibilityOrHide = () => {
      if (document.visibilityState === 'hidden') {
        flushStudyTime(true);
      }
    };
    const handlePageHide = () => flushStudyTime(true);

    document.addEventListener('visibilitychange', handleVisibilityOrHide);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(tickInterval);
      activityEvents.forEach((evt) => window.removeEventListener(evt, markActivity));
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
      window.removeEventListener('pagehide', handlePageHide);
      flushStudyTime(true);
    };
  }, [token, student, flushStudyTime]);

  const login = (newToken, studentData) => {
    localStorage.setItem('studyhub_student_token', newToken);
    setToken(newToken);
    setStudent(studentData);
    setIsAuthModalOpen(false);
    setAuthPromptMessage('');
  };

  const logout = () => {
    flushStudyTime(true);
    localStorage.removeItem('studyhub_student_token');
    setToken(null);
    setStudent(null);
    setSessionStudySeconds(0);
    setIsTimerActive(false);
  };

  const openAuthModal = (tab = 'login', message = '') => {
    setAuthModalTab(tab);
    setAuthPromptMessage(message);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthPromptMessage('');
  };

  return (
    <AuthContext.Provider
      value={{
        student,
        token,
        isAuthenticated: !!student,
        isLoading,
        isAuthModalOpen,
        authModalTab,
        authPromptMessage,
        sessionStudySeconds,
        isTimerActive,
        flushStudyTime,
        login,
        logout,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
