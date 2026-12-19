import React from 'react';
import { useAuth } from '../context/AuthContext';
import StudentAuthCard from './StudentAuthCard';

export default function AuthModal() {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    authPromptMessage
  } = useAuth();

  if (!isAuthModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest/60 backdrop-blur-sm animate-fadeIn">
      <div className="max-w-md w-full max-h-[90vh] overflow-y-auto rounded-2xl">
        <StudentAuthCard
          activeTab={authModalTab}
          onTabChange={setAuthModalTab}
          promptMessage={authPromptMessage}
          onClose={closeAuthModal}
        />
      </div>
    </div>
  );
}
