import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('studyhub_student_token'));
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'register' | 'forgot'
  const [authPromptMessage, setAuthPromptMessage] = useState('');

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
          // Token expired or invalid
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

  const login = (newToken, studentData) => {
    localStorage.setItem('studyhub_student_token', newToken);
    setToken(newToken);
    setStudent(studentData);
    setIsAuthModalOpen(false);
    setAuthPromptMessage('');
  };

  const logout = () => {
    localStorage.removeItem('studyhub_student_token');
    setToken(null);
    setStudent(null);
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
