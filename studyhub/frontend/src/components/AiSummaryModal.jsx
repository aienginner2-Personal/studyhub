import React, { useState, useEffect, useCallback } from 'react';
import {
  X, Sparkles, BookOpen, CheckCircle2, Copy, Check,
  AlertCircle, RefreshCw, Clock, Award, FileText, Lock, ListChecks, Lightbulb
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AiSummaryModal({ resource, onClose, onOpenPdf, onSummaryCached }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [status, setStatus] = useState('loading'); // 'loading' | 'generating' | 'ready' | 'needs_login' | 'not_configured' | 'error'
  const [summary, setSummary] = useState(null);
  const [isCached, setIsCached] = useState(false);
  const [pointsAdded, setPointsAdded] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [checkedItems, setCheckedItems] = useState({});

  const fetchOrGenerate = useCallback(async (allowGenerate = true) => {
    if (!resource?.id) return;
    setStatus('loading');
    setErrorMsg('');
    setPointsAdded(0);

    try {
      // Step 1: Always check Neon cache first (instant & zero API cost!)
      const checkRes = await api.getResourceSummary(resource.id);
      if (checkRes?.success && checkRes.cached && checkRes.summary) {
        setSummary(checkRes.summary);
        setIsCached(true);
        setPointsAdded(checkRes.pointsAdded || 0);
        setStatus('ready');
        if (onSummaryCached) onSummaryCached(resource.id);
        return;
      }

      // Step 2: Not cached yet — check if AI key is configured on Render
      if (checkRes && checkRes.aiConfigured === false) {
        setStatus('not_configured');
        return;
      }

      // Step 3: Require student login before spending Gemini free-tier quota
      if (!isAuthenticated) {
        setStatus('needs_login');
        return;
      }

      if (!allowGenerate) {
        setStatus('error');
        setErrorMsg('Summary is not generated yet.');
        return;
      }

      // Step 4: Generate ONCE with Gemini AI and save permanently in Neon
      setStatus('generating');
      const genRes = await api.generateResourceSummary(resource.id);
      if (genRes?.success && genRes.summary) {
        setSummary(genRes.summary);
        setIsCached(Boolean(genRes.cached));
        setPointsAdded(genRes.pointsAdded || 0);
        setStatus('ready');
        if (onSummaryCached) onSummaryCached(resource.id);
      } else if (genRes?.code === 'AI_NOT_CONFIGURED') {
        setStatus('not_configured');
      } else {
        setStatus('error');
        setErrorMsg(genRes?.message || 'Could not generate AI summary right now.');
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'Network error while reaching AI summarizer.');
    }
  }, [resource?.id, isAuthenticated, onSummaryCached]);

  useEffect(() => {
    setCheckedItems({});
    setCopied(false);
    fetchOrGenerate(true);
  }, [fetchOrGenerate]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!resource) return null;

  const handleCopy = async () => {
    if (!summary) return;
    const text = [
      `${resource.title} (${resource.subject_code}) — AI Study Summary`,
      '',
      `TL;DR: ${summary.tldr || ''}`,
      '',
      'Key Concepts:',
      ...(summary.keyConcepts || []).map((c, i) => `${i + 1}. ${c.heading}: ${c.explanation}`),
      ...(summary.importantFormulas?.length
        ? ['', 'Important Formulas & Rules:', ...summary.importantFormulas.map((f) => `• ${f}`)]
        : []),
      ...(summary.examPoints?.length
        ? ['', 'Exam-Focus Points:', ...summary.examPoints.map((p) => `• ${p}`)]
        : []),
      ...(summary.revisionChecklist?.length
        ? ['', 'Quick Revision Checklist:', ...summary.revisionChecklist.map((r) => `[ ] ${r}`)]
        : [])
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // ignore clipboard errors quietly
    }
  };

  const difficultyStyles = {
    Easy: 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30',
    Moderate: 'bg-amber-500/15 text-amber-800 border-amber-500/30',
    Advanced: 'bg-terracotta/15 text-terracotta-dark border-terracotta/30'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-forest/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-alabaster rounded-3xl shadow-2xl border border-[#CBD5CE]/70 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Top Header */}
        <div className="bg-gradient-to-r from-forest via-[#24382D] to-sage-dark text-alabaster px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-amber-200">
                  AI Notes Summary
                </span>
                {status === 'ready' && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                    {isCached ? 'Cached • Instant' : 'Freshly Generated'}
                  </span>
                )}
              </div>
              <h2 className="font-bold text-sm sm:text-base truncate mt-0.5">
                {resource.title}
              </h2>
              <p className="text-[11px] text-alabaster/75 font-mono truncate">
                {resource.subject_code} • {resource.subject_name}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-alabaster/80 hover:text-white hover:bg-white/15 transition-colors shrink-0"
            title="Close Summary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">

          {(status === 'loading' || status === 'generating') && (
            <div className="py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-full border-3 border-sage border-t-transparent animate-spin mx-auto" />
              <div className="space-y-1.5 max-w-md mx-auto">
                <p className="text-base font-bold text-forest">
                  {status === 'generating'
                    ? 'Gemini AI is reading this PDF & making simple notes...'
                    : 'Checking saved AI summary...'}
                </p>
                <p className="text-xs text-forest/65 leading-relaxed">
                  {status === 'generating'
                    ? 'This usually takes 10–25 seconds the very first time. Once created, it is saved forever so every student opens it instantly!'
                    : 'Looking up cached summary from StudyHub database...'}
                </p>
              </div>
            </div>
          )}

          {status === 'not_configured' && (
            <div className="py-10 px-6 text-center bg-white rounded-2xl border border-[#CBD5CE]/70 space-y-4 max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-forest">AI Summarizer Ready — API Key Pending</h3>
                <p className="text-xs text-forest/70 leading-relaxed">
                  The AI PDF Summarizer is built and ready! Once the admin adds the free{' '}
                  <code className="px-1.5 py-0.5 rounded bg-palesage font-mono text-[11px] text-forest">GEMINI_API_KEY</code>{' '}
                  environment variable on Render (from Google AI Studio), clicking <strong>AI Summary</strong> will summarize every PDF automatically and save it permanently.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {onOpenPdf && (
                  <button
                    onClick={() => onOpenPdf(resource)}
                    className="px-4 py-2 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Read PDF Directly
                  </button>
                )}
                <button
                  onClick={() => fetchOrGenerate(true)}
                  className="px-4 py-2 rounded-xl bg-palesage border border-[#CBD5CE] text-forest text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            </div>
          )}

          {status === 'needs_login' && (
            <div className="py-10 px-6 text-center bg-white rounded-2xl border border-[#CBD5CE]/70 space-y-4 max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-sage/15 text-sage flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-forest">Sign in to Generate This First AI Summary</h3>
                <p className="text-xs text-forest/70 leading-relaxed">
                  This PDF has not been summarized yet. Log in with your free Student Account to generate it (and earn <strong>+5 XP</strong>!). Once generated, it opens instantly for everyone.
                </p>
              </div>
              <button
                onClick={() => {
                  onClose();
                  openAuthModal('login', 'Log in to generate AI PDF summary and earn +5 XP!');
                }}
                className="px-5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold shadow-sm"
              >
                Student Login / Register
              </button>
            </div>
          )}

          {status === 'error' && (
            <div className="py-10 px-6 text-center bg-white rounded-2xl border border-terracotta/40 space-y-4 max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-forest">Could Not Load AI Summary</h3>
                <p className="text-xs text-forest/75">{errorMsg}</p>
              </div>
              <button
                onClick={() => fetchOrGenerate(true)}
                className="px-4 py-2 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Try Again
              </button>
            </div>
          )}

          {status === 'ready' && summary && (
            <div className="space-y-5">

              {/* Meta & XP Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className={`px-2.5 py-1 rounded-full font-semibold border ${difficultyStyles[summary.difficultyLevel] || difficultyStyles.Moderate}`}>
                    {summary.difficultyLevel || 'Moderate'} Level
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-palesage text-forest font-medium inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-sage" />
                    ~{summary.estimatedReadMins || 4} min read
                  </span>
                  {summary.readCount > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#CBD5CE] text-forest/70 font-medium">
                      {summary.readCount} reads
                    </span>
                  )}
                </div>

                {pointsAdded > 0 && (
                  <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-900 text-xs font-bold inline-flex items-center gap-1 animate-bounce">
                    <Award className="w-3.5 h-3.5" />
                    +{pointsAdded} XP Earned!
                  </span>
                )}
              </div>

              {/* TL;DR Overview */}
              <div className="p-4 sm:p-5 rounded-2xl bg-palesage border border-sage/30 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sage-dark flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Quick Summary (TL;DR)
                </h3>
                <p className="text-sm text-forest leading-relaxed font-medium">
                  {summary.tldr}
                </p>
              </div>

              {/* Key Concepts */}
              {summary.keyConcepts?.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold text-forest flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-sage" />
                    Key Concepts Explained Simply
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {summary.keyConcepts.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-1.5 hover:border-sage/50 transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          <span className="w-5 h-5 rounded-md bg-sage/15 text-sage-dark font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <h4 className="font-bold text-forest text-xs sm:text-sm leading-snug">
                            {item.heading}
                          </h4>
                        </div>
                        <p className="text-xs text-forest/75 leading-relaxed pl-7">
                          {item.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Important Formulas / Syntax / Definitions */}
              {summary.importantFormulas?.length > 0 && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#CBD5CE]/70 space-y-3">
                  <h3 className="text-sm font-extrabold text-forest flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sage-dark" />
                    Important Formulas, Syntax &amp; Rules
                  </h3>
                  <ul className="space-y-2">
                    {summary.importantFormulas.map((formula, idx) => (
                      <li
                        key={idx}
                        className="px-3 py-2 rounded-xl bg-alabaster border border-[#CBD5CE]/60 font-mono text-xs text-forest leading-relaxed"
                      >
                        {formula}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Exam-Focused Points */}
              {summary.examPoints?.length > 0 && (
                <div className="p-4 sm:p-5 rounded-2xl bg-terracotta/5 border border-terracotta/30 space-y-3">
                  <h3 className="text-sm font-extrabold text-terracotta-dark flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-terracotta" />
                    Exam-Focus Points (AKTU / Semester Prep)
                  </h3>
                  <ul className="space-y-2">
                    {summary.examPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-forest leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-terracotta shrink-0 mt-2" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Interactive Revision Checklist */}
              {summary.revisionChecklist?.length > 0 && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-3">
                  <h3 className="text-sm font-extrabold text-forest flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-sage" />
                    Last-Minute Revision Checklist
                  </h3>
                  <div className="space-y-2">
                    {summary.revisionChecklist.map((task, idx) => {
                      const done = Boolean(checkedItems[idx]);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                          className={`w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors ${
                            done
                              ? 'bg-palesage/70 border-sage/40 text-forest/60 line-through'
                              : 'bg-alabaster border-[#CBD5CE]/50 text-forest hover:bg-palesage/40'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                              done ? 'bg-sage border-sage text-white' : 'bg-white border-[#CBD5CE]'
                            }`}
                          >
                            {done && <Check className="w-3 h-3" />}
                          </span>
                          <span className="text-xs leading-relaxed">{task}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-forest/55 text-center pt-1">
                Generated by Google Gemini AI ({summary.modelUsed || 'gemini-2.5-flash'}) • Always cross-check formulas with the original PDF.
              </p>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-palesage/80 border-t border-[#CBD5CE]/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {status === 'ready' && summary && (
              <button
                onClick={handleCopy}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-alabaster border border-[#CBD5CE] text-xs font-semibold text-forest flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-sage" /> : <Copy className="w-3.5 h-3.5 text-sage" />}
                {copied ? 'Copied!' : 'Copy Notes'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onOpenPdf && (
              <button
                onClick={() => onOpenPdf(resource)}
                className="px-3.5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Open Full PDF
              </button>
            )}
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-alabaster border border-[#CBD5CE] text-xs font-semibold text-forest transition-colors"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
