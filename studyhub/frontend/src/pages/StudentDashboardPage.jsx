import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Clock, BookOpen, FileCheck2, Trophy, Flame, Target, Sparkles,
  Eye, Download, RefreshCw, Search, ArrowRight, CheckCircle2,
  GraduationCap, Layers, Award, FileText, Lock, RotateCcw, Medal
} from 'lucide-react';

function formatDuration(totalSeconds = 0) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${remSecs}s`;
  return `${remSecs}s`;
}

function formatClock(totalSeconds = 0) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`;
}

function formatRelativeTime(isoString) {
  if (!isoString) return 'Recently';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function ProgressBar({ percent = 0, barClass = 'from-sage to-sage-light', heightClass = 'h-3' }) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  return (
    <div className={`w-full ${heightClass} rounded-full bg-palesage border border-[#CBD5CE]/60 overflow-hidden`}>
      <div
        className={`h-full rounded-full bg-gradient-to-r ${barClass} transition-all duration-700 ease-out`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export default function StudentDashboardPage({ onSelectResource, onOpenSummary, onOpenQuiz, onNavigate }) {
  const { student, sessionStudySeconds, isTimerActive, flushStudyTime } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [snapshotSessionSec, setSnapshotSessionSec] = useState(0);

  // Accessed PDFs filter state
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'notes' | 'pyq'
  const [historySearch, setHistorySearch] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const [savingGoal, setSavingGoal] = useState(false);

  const loadDashboard = useCallback(async (showSpinner = true) => {
    if (showSpinner) setIsLoading(true);
    else setIsRefreshing(true);
    setErrorMsg('');

    try {
      const res = await api.getStudentDashboard();
      if (res.success && res.dashboard) {
        setDashboard(res.dashboard);
        setSnapshotSessionSec(sessionStudySeconds);
      } else {
        setErrorMsg(res.message || 'Could not load your dashboard.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to connect to StudyHub server.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [sessionStudySeconds]);

  useEffect(() => {
    loadDashboard(true);
    // Load initially on mount/auth change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id]);

  const handleManualRefresh = async () => {
    flushStudyTime(false);
    await loadDashboard(false);
  };

  const handleGoalChange = async (minutes) => {
    if (!dashboard || savingGoal) return;
    setSavingGoal(true);
    try {
      const res = await api.updateStudyGoal(minutes);
      if (res.success) {
        setDashboard((prev) => {
          if (!prev) return prev;
          const todaySecs = prev.stats.todayStudySeconds;
          const pct = Math.min(100, Math.round((todaySecs / (minutes * 60)) * 100));
          return {
            ...prev,
            stats: { ...prev.stats, dailyGoalMinutes: minutes, dailyGoalPercent: pct },
            progress: {
              ...prev.progress,
              dailyGoal: {
                ...prev.progress.dailyGoal,
                goalMinutes: minutes,
                percent: pct
              }
            }
          };
        });
      }
    } catch (e) {
      // ignore quietly
    } finally {
      setSavingGoal(false);
    }
  };

  const handleOpenPreview = (resItem) => {
    if (onSelectResource) {
      onSelectResource(resItem);
    }
  };

  const handleDownloadPdf = async (resItem) => {
    setDownloadingId(resItem.id);
    try {
      await api.downloadResourceFile(resItem.id, `${resItem.title || 'document'}.pdf`, null, resItem.file_path);
      await loadDashboard(false);
    } catch (err) {
      alert('Download error: ' + err.message);
    } finally {
      setDownloadingId(null);
    }
  };

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good Morning';
    if (hr < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const accessedResources = dashboard?.accessedResources || [];
  const filteredHistory = useMemo(() => {
    return accessedResources.filter((item) => {
      if (activeFilter === 'pyq' && item.category !== 'pyq') return false;
      if (activeFilter === 'notes' && item.category === 'pyq') return false;
      if (historySearch.trim()) {
        const q = historySearch.trim().toLowerCase();
        const hay = `${item.title} ${item.subject_name} ${item.subject_code} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accessedResources, activeFilter, historySearch]);

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center space-y-3 animate-fadeIn">
        <div className="w-10 h-10 rounded-full border-3 border-sage border-t-transparent animate-spin" />
        <p className="text-sm font-medium text-forest/70">Loading your personal StudyHub dashboard...</p>
      </div>
    );
  }

  if (errorMsg && !dashboard) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 rounded-3xl bg-white border border-terracotta/40 text-center space-y-4">
        <p className="text-sm font-bold text-terracotta">{errorMsg}</p>
        <button
          onClick={() => loadDashboard(true)}
          className="px-5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold"
        >
          Retry Loading Dashboard
        </button>
      </div>
    );
  }

  const profile = dashboard?.student || student;
  const stats = dashboard?.stats || {};
  const progress = dashboard?.progress || {};
  const levelInfo = progress.levelInfo || { level: 1, title: 'Fresher Starter', currentPoints: 0, nextLevelPoints: 100, pointsToNext: 100, progressPercent: 0 };

  const liveDelta = Math.max(0, sessionStudySeconds - snapshotSessionSec);
  const liveTotalSeconds = (stats.totalStudySeconds || 0) + liveDelta;
  const liveTodaySeconds = (stats.todayStudySeconds || 0) + liveDelta;
  const goalMinutes = stats.dailyGoalMinutes || 30;
  const liveDailyPercent = Math.min(100, Math.round((liveTodaySeconds / (goalMinutes * 60)) * 100));

  const notesListCount = accessedResources.filter((r) => r.category !== 'pyq').length;
  const pyqListCount = accessedResources.filter((r) => r.category === 'pyq').length;

  return (
    <div className="space-y-8 pb-12 animate-fadeIn">

      {/* 1. PERSONALIZED HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest via-[#24382D] to-sage-dark text-alabaster p-6 sm:p-8 shadow-lg">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-sage-light/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-48 h-48 rounded-full bg-terracotta/15 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Identity & Active Timer */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-alabaster">
                <GraduationCap className="w-3.5 h-3.5 text-terracotta-light" />
                {profile?.department === 'aiml' ? 'CSE (AI & ML)' : 'CSE Core'} • Year {profile?.year || 1}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${
                  isTimerActive
                    ? 'bg-sage/30 border-sage-light/50 text-white'
                    : 'bg-white/10 border-white/15 text-alabaster/75'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isTimerActive ? 'bg-emerald-400 animate-pulse' : 'bg-alabaster/50'}`} />
                {isTimerActive ? `Live Timer • ${formatClock(sessionStudySeconds)}` : 'Timer Paused'}
              </span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {greeting}, {profile?.full_name?.split(' ')[0] || 'Student'}!
              </h1>
              <p className="text-xs sm:text-sm text-alabaster/75 font-mono mt-1">
                @{profile?.user_id} • Reg No: {profile?.registration_number}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => onNavigate && onNavigate('resources')}
                className="px-4 py-2 rounded-xl bg-sage-light hover:bg-sage text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Browse Notes
              </button>
              <button
                onClick={() => onNavigate && onNavigate('pyqs')}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                Explore PYQs
              </button>
              <button
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-alabaster/90 text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-60"
                title="Sync study time & refresh history"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                Sync
              </button>
            </div>
          </div>

          {/* Rank & XP Progress Card */}
          <div className="w-full lg:w-80 p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-terracotta/90 text-white flex items-center justify-center shadow-sm">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-alabaster/70 block">
                    Level {levelInfo.level} Rank
                  </span>
                  <strong className="text-sm font-bold text-white">{levelInfo.title}</strong>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white/15 text-xs font-mono font-bold text-white">
                {levelInfo.currentPoints} XP
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="w-full h-2.5 rounded-full bg-black/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-terracotta-light via-amber-300 to-emerald-300 transition-all duration-700"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-alabaster/80">
                <span>{levelInfo.progressPercent}% to next rank</span>
                <span>
                  {levelInfo.pointsToNext > 0
                    ? `${levelInfo.pointsToNext} pts needed`
                    : 'Max Tier Reached!'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PERSONAL KPI CARDS */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-forest/65">Total Study Time</span>
            <div className="w-9 h-9 rounded-xl bg-sage/12 text-sage flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-forest font-mono">
            {formatDuration(liveTotalSeconds)}
          </div>
          <div className="text-[11px] text-sage-dark font-medium">
            Today: {formatDuration(liveTodaySeconds)}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-forest/65">Notes &amp; Labs Accessed</span>
            <div className="w-9 h-9 rounded-xl bg-palesage text-forest flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-sage" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {stats.notesAccessedCount || 0}
          </div>
          <div className="text-[11px] text-forest/60">
            Unique PDFs you opened/saved
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-forest/65">PYQs Accessed</span>
            <div className="w-9 h-9 rounded-xl bg-terracotta/12 text-terracotta flex items-center justify-center">
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {stats.pyqsAccessedCount || 0}
          </div>
          <div className="text-[11px] text-forest/60">
            {stats.totalDownloadsByStudent || 0} downloads • {stats.totalPreviewsByStudent || 0} previews
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-forest/65">Quizzes Done</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {stats.quizzesCompletedCount || 0}
          </div>
          <div className="text-[11px] text-sage-dark font-medium">
            Avg Accuracy: {stats.avgAccuracyPercent || 0}%
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-2 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-forest/65">Points &amp; Streak</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {stats.points || 0} <span className="text-xs font-semibold text-forest/60">pts</span>
          </div>
          <div className="text-[11px] text-terracotta font-semibold flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" />
            {stats.currentStreak || 0} day study streak
          </div>
        </div>
      </section>

      {/* 3. PROGRESS BARS & LEARNING TRACKERS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left: Core Goal & Material Coverage Bars */}
        <div className="lg:col-span-6 p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-forest flex items-center gap-2">
                <Target className="w-5 h-5 text-sage" />
                Your Study Progress Bars
              </h2>
              <p className="text-xs text-forest/60">
                Personalized metrics tracked privately for @{profile?.user_id}
              </p>
            </div>
          </div>

          {/* Daily Study Goal Bar */}
          <div className="p-4 rounded-2xl bg-alabaster border border-[#CBD5CE]/50 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-forest block">Daily Study Time Goal</span>
                <span className="text-[11px] text-forest/65">
                  {Math.floor(liveTodaySeconds / 60)} min studied today of {goalMinutes} min target
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-sage/15 text-sage-dark font-mono font-bold text-xs">
                {liveDailyPercent}%
              </span>
            </div>

            <ProgressBar
              percent={liveDailyPercent}
              barClass="from-sage-dark via-sage to-emerald-500"
              heightClass="h-3.5"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-forest/60">Daily target:</span>
              <div className="flex items-center gap-1.5">
                {[15, 30, 60, 90].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => handleGoalChange(mins)}
                    disabled={savingGoal}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      goalMinutes === mins
                        ? 'bg-sage text-white shadow-xs'
                        : 'bg-white border border-[#CBD5CE] text-forest/75 hover:bg-palesage'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Notes & Practicals Coverage Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-forest">Notes &amp; Practicals Covered</span>
                <span className="text-forest/60 ml-1.5">
                  ({progress.notesCoverage?.scopeLabel || 'Stream'})
                </span>
              </div>
              <span className="font-mono font-bold text-sage-dark">
                {progress.notesCoverage?.accessed || 0} / {progress.notesCoverage?.totalAvailable || 0} ({progress.notesCoverage?.percent || 0}%)
              </span>
            </div>
            <ProgressBar
              percent={progress.notesCoverage?.percent || 0}
              barClass="from-sage to-sage-light"
              heightClass="h-3"
            />
          </div>

          {/* PYQs Coverage Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-forest">University PYQs Covered</span>
                <span className="text-forest/60 ml-1.5">
                  ({progress.pyqsCoverage?.scopeLabel || 'Stream'})
                </span>
              </div>
              <span className="font-mono font-bold text-terracotta-dark">
                {progress.pyqsCoverage?.accessed || 0} / {progress.pyqsCoverage?.totalAvailable || 0} ({progress.pyqsCoverage?.percent || 0}%)
              </span>
            </div>
            <ProgressBar
              percent={progress.pyqsCoverage?.percent || 0}
              barClass="from-terracotta to-terracotta-light"
              heightClass="h-3"
            />
          </div>

          {/* Upcoming AI & Quizzes Readiness Strip */}
          <div className="p-3.5 rounded-2xl bg-palesage/80 border border-[#CBD5CE]/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-sage shrink-0" />
              <div className="text-xs">
                <strong className="text-forest">Points Guide:</strong>{' '}
                <span className="text-forest/75">+5 XP Preview • +10 XP Download • +5 XP AI Summary • +20+ XP Quiz • +2 XP / 5m</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Subject-wise Progress Breakdown */}
        <div className="lg:col-span-6 p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-forest flex items-center gap-2">
                <Layers className="w-5 h-5 text-terracotta" />
                Subject-wise Completion
              </h2>
              <p className="text-xs text-forest/60">
                How many materials you have accessed per subject
              </p>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('resources')}
              className="text-xs font-semibold text-sage hover:underline flex items-center gap-1"
            >
              <span>All Subjects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {(!progress.subjectBreakdown || progress.subjectBreakdown.length === 0) ? (
            <div className="py-10 text-center rounded-2xl bg-alabaster border border-[#CBD5CE]/50 px-4 space-y-2">
              <BookOpen className="w-8 h-8 text-forest/30 mx-auto" />
              <p className="text-xs text-forest/65">
                Start opening Notes or PYQs to see your subject-by-subject progress bars here.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {progress.subjectBreakdown.map((sub) => (
                <div
                  key={sub.subject_id}
                  className="p-3.5 rounded-2xl bg-alabaster border border-[#CBD5CE]/50 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-palesage border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest shrink-0">
                          {sub.subject_code}
                        </span>
                        <span className="text-xs font-bold text-forest truncate">
                          {sub.subject_name}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-forest/80 shrink-0">
                      {sub.accessedResources}/{sub.totalResources} ({sub.percent}%)
                    </span>
                  </div>
                  <ProgressBar
                    percent={sub.percent}
                    barClass={sub.percent >= 75 ? 'from-sage to-emerald-500' : 'from-sage-dark to-sage-light'}
                    heightClass="h-2"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

      </section>

      {/* 3B. MOTIVATIONAL BADGES & UNIT-WISE QUIZ HISTORY */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left: Motivational Badges */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-forest flex items-center gap-2">
                <Medal className="w-5 h-5 text-amber-600" />
                Achievement Badges
              </h2>
              <p className="text-xs text-forest/60">
                Unlock badges as you study, read summaries &amp; ace quizzes
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-900 font-mono font-bold text-xs shrink-0">
              {stats.unlockedBadgesCount || 0} / {stats.totalBadgesCount || 6}
            </span>
          </div>

          <ProgressBar
            percent={((stats.unlockedBadgesCount || 0) / Math.max(1, stats.totalBadgesCount || 6)) * 100}
            barClass="from-amber-400 via-terracotta to-sage"
            heightClass="h-2.5"
          />

          <div className="grid grid-cols-2 gap-3 pt-1">
            {(dashboard?.badges || []).map((badge) => {
              const IconMap = {
                book: BookOpen,
                sparkles: Sparkles,
                trophy: Trophy,
                target: Target,
                flame: Flame,
                award: Award
              };
              const BadgeIcon = IconMap[badge.icon] || Award;
              return (
                <div
                  key={badge.id}
                  className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                    badge.unlocked
                      ? 'bg-gradient-to-br from-amber-50 via-white to-palesage border-amber-400/60 shadow-xs'
                      : 'bg-alabaster/70 border-[#CBD5CE]/50 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        badge.unlocked
                          ? 'bg-amber-400/90 text-forest shadow-xs'
                          : 'bg-palesage text-forest/40'
                      }`}
                    >
                      <BadgeIcon className="w-4 h-4" />
                    </div>
                    {badge.unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-sage" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-forest/35" />
                    )}
                  </div>
                  <div>
                    <h3 className={`text-xs font-bold ${badge.unlocked ? 'text-forest' : 'text-forest/70'}`}>
                      {badge.title}
                    </h3>
                    <p className="text-[10px] text-forest/60 leading-snug mt-0.5">
                      {badge.description}
                    </p>
                  </div>
                  <div className={`text-[10px] font-mono font-bold ${badge.unlocked ? 'text-sage-dark' : 'text-forest/50'}`}>
                    {badge.progressText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Unit-Wise Quiz History & Accuracy Bars */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-forest flex items-center gap-2">
                <Trophy className="w-5 h-5 text-terracotta" />
                Unit-Wise Quiz History &amp; Scores
              </h2>
              <p className="text-xs text-forest/60">
                Your best scores, accuracy %, and XP across completed Unit quizzes
              </p>
            </div>
            {stats.quizzesCompletedCount > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-sage/15 text-sage-dark text-xs font-bold font-mono">
                Best: {stats.bestAccuracyPercent || 0}%
              </span>
            )}
          </div>

          {(!dashboard?.quizHistory?.unitBreakdown || dashboard.quizHistory.unitBreakdown.length === 0) ? (
            <div className="py-12 px-6 text-center rounded-2xl bg-alabaster border border-[#CBD5CE]/50 space-y-3">
              <Trophy className="w-10 h-10 text-forest/25 mx-auto" />
              <div className="space-y-1 max-w-sm mx-auto">
                <h3 className="text-sm font-bold text-forest">No Unit Quizzes Completed Yet</h3>
                <p className="text-xs text-forest/65">
                  Open Resources and click <strong>Take Unit Quiz</strong> on any tagged PDF to test yourself, earn <strong>+20+ XP</strong>, and unlock badges!
                </p>
              </div>
              <button
                onClick={() => onNavigate && onNavigate('resources')}
                className="px-4 py-2 rounded-xl bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Trophy className="w-3.5 h-3.5" />
                Explore Unit Quizzes
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {dashboard.quizHistory.unitBreakdown.map((q) => (
                <div
                  key={q.resource_id || q.quiz_id}
                  className="p-4 rounded-2xl bg-alabaster border border-[#CBD5CE]/60 hover:border-terracotta/50 transition-colors space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {q.subject_code && (
                          <span className="px-2 py-0.5 rounded bg-white border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest">
                            {q.subject_code}
                          </span>
                        )}
                        {q.unit_number && (
                          <span className="px-2 py-0.5 rounded-full bg-forest text-alabaster font-mono font-bold text-[10px]">
                            UNIT {q.unit_number}
                          </span>
                        )}
                        <span className="text-[10px] text-forest/55 font-medium">
                          {q.attemptsCount} {q.attemptsCount === 1 ? 'attempt' : 'attempts'} • {formatRelativeTime(q.lastAttemptedAt)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-forest truncate">{q.title}</h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-900 font-mono font-bold text-[11px]">
                        +{q.totalXpEarned} XP
                      </span>
                      {onOpenQuiz && q.resource_id && (
                        <button
                          onClick={() => onOpenQuiz({
                            id: q.resource_id,
                            title: q.resource_title || q.title,
                            subject_code: q.subject_code,
                            subject_name: q.subject_name,
                            unit_number: q.unit_number
                          })}
                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-terracotta hover:text-white border border-terracotta/40 text-terracotta-dark text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Retake
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-forest/70 font-medium">
                        Best Score: <strong className="text-forest font-mono">{q.bestScore}/{q.totalQuestions}</strong>
                      </span>
                      <span className={`font-mono font-bold ${q.bestAccuracy >= 80 ? 'text-sage-dark' : q.bestAccuracy >= 50 ? 'text-amber-700' : 'text-terracotta-dark'}`}>
                        {q.bestAccuracy}% Accuracy
                      </span>
                    </div>
                    <ProgressBar
                      percent={q.bestAccuracy}
                      barClass={
                        q.bestAccuracy >= 80
                          ? 'from-sage to-emerald-500'
                          : q.bestAccuracy >= 50
                            ? 'from-amber-400 to-amber-500'
                            : 'from-terracotta to-terracotta-light'
                      }
                      heightClass="h-2.5"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </section>

      {/* 4. PERSONAL ACCESSED PDFs, NOTES & PYQs HISTORY */}
      <section className="p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-forest flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-sage" />
              Your Accessed PDFs, Notes &amp; PYQs
            </h2>
            <p className="text-xs text-forest/65 mt-0.5">
              Only files accessed by <strong>{profile?.full_name}</strong> (@{profile?.user_id}) appear here.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Filter Tabs */}
            <div className="inline-flex rounded-xl bg-palesage p-1 border border-[#CBD5CE]/60">
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeFilter === 'all' ? 'bg-white text-forest shadow-xs' : 'text-forest/70 hover:text-forest'
                }`}
              >
                All ({accessedResources.length})
              </button>
              <button
                onClick={() => setActiveFilter('notes')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeFilter === 'notes' ? 'bg-white text-forest shadow-xs' : 'text-forest/70 hover:text-forest'
                }`}
              >
                Notes &amp; Labs ({notesListCount})
              </button>
              <button
                onClick={() => setActiveFilter('pyq')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeFilter === 'pyq' ? 'bg-white text-forest shadow-xs' : 'text-forest/70 hover:text-forest'
                }`}
              >
                PYQs ({pyqListCount})
              </button>
            </div>

            {/* History Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-forest/45" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search your files..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-[#CBD5CE] bg-alabaster text-xs text-forest focus:outline-none focus:ring-2 focus:ring-sage/40"
              />
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="py-12 px-6 text-center rounded-2xl bg-alabaster border border-[#CBD5CE]/50 space-y-4">
            <BookOpen className="w-10 h-10 text-forest/30 mx-auto" />
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-base font-bold text-forest">
                {accessedResources.length === 0
                  ? 'You have not opened any PDFs yet'
                  : 'No accessed PDFs match this filter'}
              </h3>
              <p className="text-xs text-forest/65">
                {accessedResources.length === 0
                  ? 'Preview or download any Note, Practical File, or University PYQ and it will automatically appear in your personal study history with points!'
                  : 'Try switching tabs or clearing your search box.'}
              </p>
            </div>
            {accessedResources.length === 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  onClick={() => onNavigate && onNavigate('resources')}
                  className="px-4 py-2 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold"
                >
                  Open Study Resources
                </button>
                <button
                  onClick={() => onNavigate && onNavigate('pyqs')}
                  className="px-4 py-2 rounded-xl bg-white border border-[#CBD5CE] hover:bg-palesage text-forest text-xs font-semibold"
                >
                  Open University PYQs
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHistory.map((item) => {
              const isPyq = item.category === 'pyq';
              return (
                <div
                  key={item.resource_id}
                  className="p-4 rounded-2xl bg-alabaster border border-[#CBD5CE]/70 hover:border-sage/60 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest">
                        {item.subject_code}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {item.unit_number && (
                          <span className="px-2 py-0.5 rounded-full bg-forest text-alabaster font-mono text-[10px] font-bold">
                            UNIT {item.unit_number}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isPyq
                              ? 'bg-terracotta/15 text-terracotta-dark'
                              : 'bg-sage/15 text-sage-dark'
                          }`}
                        >
                          {item.category}
                        </span>
                        <span className="text-[10px] text-forest/55 font-medium">
                          {formatRelativeTime(item.last_accessed_at)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-forest line-clamp-2 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-forest/65 mt-0.5 truncate">
                        {item.subject_name} • Year {item.year}, Sem {item.semester}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {item.preview_count > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-palesage text-forest/80 font-medium">
                          Previewed {item.preview_count}x
                        </span>
                      )}
                      {item.download_count > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-sage/15 text-sage-dark font-semibold">
                          Downloaded {item.download_count}x
                        </span>
                      )}
                      <span className="text-forest/50 font-mono">{item.file_size}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#CBD5CE]/50 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => handleOpenPreview(item)}
                      className="flex-1 py-1.5 px-2.5 rounded-xl bg-white hover:bg-palesage border border-[#CBD5CE] text-xs font-semibold text-forest flex items-center justify-center gap-1 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-sage" />
                      Open
                    </button>
                    {onOpenSummary && (
                      <button
                        onClick={() => onOpenSummary(item)}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-900 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Summary
                      </button>
                    )}
                    {onOpenQuiz && (
                      <button
                        onClick={() => onOpenQuiz(item)}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-terracotta/12 hover:bg-terracotta/22 border border-terracotta/40 text-terracotta-dark text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        Quiz
                      </button>
                    )}
                    <button
                      onClick={() => handleDownloadPdf(item)}
                      disabled={downloadingId === item.id}
                      className="flex-1 py-1.5 px-2.5 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {downloadingId === item.id ? '...' : 'Save'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

    </div>
  );
}
