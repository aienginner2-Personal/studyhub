import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import StudentAuthCard from '../components/StudentAuthCard';
import { BookOpen, Download, ShieldCheck, Sparkles, UserCheck, ArrowRight, LogOut } from 'lucide-react';

export default function StudentLoginPage({ initialTab = 'login', onNavigate }) {
  const { student, isAuthenticated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    setActiveTab(initialTab || 'login');
  }, [initialTab]);

  if (isAuthenticated && student) {
    return (
      <div className="max-w-2xl mx-auto py-10 animate-fadeIn">
        <div className="bg-white rounded-3xl border border-[#CBD5CE]/60 shadow-lg overflow-hidden">
          <div className="bg-palesage px-6 py-6 border-b border-[#CBD5CE]/50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-sage text-alabaster font-extrabold text-xl flex items-center justify-center shadow-sm">
                {student.full_name ? student.full_name.charAt(0).toUpperCase() : 'S'}
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sage/15 text-sage-dark text-[11px] font-semibold mb-1">
                  <UserCheck className="w-3 h-3" />
                  Signed In Student
                </div>
                <h1 className="text-xl font-extrabold text-forest">{student.full_name}</h1>
                <p className="text-xs text-forest/65 font-mono">
                  @{student.user_id} • {student.registration_number}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              className="px-3.5 py-2 rounded-xl border border-terracotta/30 text-terracotta hover:bg-terracotta/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-alabaster border border-[#CBD5CE]/50">
                <span className="text-forest/60 block">Branch</span>
                <strong className="text-forest text-sm">
                  {student.department === 'aiml' ? 'CSE (AI & ML)' : 'CSE Core'}
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-alabaster border border-[#CBD5CE]/50">
                <span className="text-forest/60 block">Academic Year</span>
                <strong className="text-forest text-sm">Year {student.year}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-alabaster border border-[#CBD5CE]/50 col-span-2 sm:col-span-1">
                <span className="text-forest/60 block">Total Logins</span>
                <strong className="text-forest text-sm">{student.login_count || 1}</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => onNavigate('dashboard')}
                className="px-5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                Open My Study Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onNavigate('resources')}
                className="px-5 py-2.5 rounded-xl bg-palesage hover:bg-sage/20 border border-sage/30 text-forest text-xs font-semibold transition-colors"
              >
                Browse Notes &amp; PDFs
              </button>
              <button
                onClick={() => onNavigate('pyqs')}
                className="px-5 py-2.5 rounded-xl bg-palesage hover:bg-sage/20 border border-sage/30 text-forest text-xs font-semibold transition-colors"
              >
                Explore University PYQs
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12 animate-fadeIn">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-5xl mx-auto">
        
        {/* Left Info Panel */}
        <div className="lg:col-span-6 space-y-6 pt-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sage/10 border border-sage/20 text-xs font-semibold text-sage-dark">
            <Sparkles className="w-3.5 h-3.5 text-sage" />
            BSACET, Mathura • Student Portal
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-forest tracking-tight leading-tight">
            Sign in to Your StudyHub Account
          </h1>

          <p className="text-sm sm:text-base text-forest/75 leading-relaxed">
            Create your free student account to unlock protected PDF downloads, save your semester progress, and prepare faster for AKTU examinations.
          </p>

          <div className="space-y-3 pt-2">
            <div className="p-4 rounded-2xl bg-palesage/70 border border-[#CBD5CE]/50 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-sage/15 text-sage flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-forest text-sm">Instant PDF Downloads</h3>
                <p className="text-xs text-forest/70">
                  Download unit notes, practical files, and solved PYQs directly on phone or laptop.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-palesage/70 border border-[#CBD5CE]/50 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-terracotta/15 text-terracotta flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-forest text-sm">Easy Self-Service Recovery</h3>
                <p className="text-xs text-forest/70">
                  Forgot your password? Reset it anytime using your User ID and recovery question.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6">
          <StudentAuthCard
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onAuthSuccess={() => onNavigate('dashboard')}
          />
        </div>

      </div>
    </div>
  );
}
