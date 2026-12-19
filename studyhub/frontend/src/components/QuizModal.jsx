import React, { useState, useEffect, useCallback } from 'react';
import {
  X, Trophy, CheckCircle2, XCircle, ChevronLeft, ChevronRight,
  RotateCcw, BookOpen, Lock, AlertCircle, Award, HelpCircle, Send
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function QuizModal({ resource, onClose, onOpenPdf }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'submitting' | 'results' | 'error'
  const [quiz, setQuiz] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadQuiz = useCallback(async () => {
    if (!resource?.id) return;
    setStatus('loading');
    setErrorMsg('');
    setResult(null);
    setAnswers({});
    setCurrentIdx(0);

    try {
      const res = await api.getQuizByResource(resource.id);
      if (res?.success && res.quiz) {
        setQuiz(res.quiz);
        setStatus('ready');
      } else {
        setStatus('error');
        setErrorMsg(res?.message || 'No published quiz available for this PDF yet.');
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'Unable to load quiz.');
    }
  }, [resource?.id]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!resource) return null;

  const questions = quiz?.questions || [];
  const activeQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const progressPercent = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const handleSelectOption = (questionId, optionIndex) => {
    setAnswers((prev) => ({ ...prev, [String(questionId)]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Log in to submit your quiz and earn XP on your dashboard!');
      return;
    }

    if (answeredCount < questions.length) {
      const proceed = window.confirm(
        `You answered ${answeredCount} of ${questions.length} questions. Submit anyway?`
      );
      if (!proceed) return;
    }

    setStatus('submitting');
    setErrorMsg('');
    try {
      const res = await api.submitQuiz(resource.id, answers);
      if (res?.success && res.result) {
        setResult(res.result);
        setStatus('results');
      } else {
        setStatus('ready');
        setErrorMsg(res?.message || 'Could not submit quiz.');
      }
    } catch (err) {
      setStatus('ready');
      setErrorMsg(err.message || 'Network error submitting quiz.');
    }
  };

  const difficultyStyles = {
    Easy: 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30',
    Moderate: 'bg-amber-500/15 text-amber-800 border-amber-500/30',
    Hard: 'bg-terracotta/15 text-terracotta-dark border-terracotta/30'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-forest/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-alabaster rounded-3xl shadow-2xl border border-[#CBD5CE]/70 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">

        {/* Top Header */}
        <div className="bg-gradient-to-r from-forest via-[#24382D] to-sage-dark text-alabaster px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-terracotta/90 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-amber-200">
                  Interactive Unit Quiz
                </span>
                {(quiz?.unit_number || resource.unit_number) && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
                    Unit {quiz?.unit_number || resource.unit_number}
                  </span>
                )}
              </div>
              <h2 className="font-bold text-sm sm:text-base truncate mt-0.5">
                {quiz?.title || resource.title}
              </h2>
              <p className="text-[11px] text-alabaster/75 font-mono truncate">
                {resource.subject_code} • {resource.subject_name}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-alabaster/80 hover:text-white hover:bg-white/15 shrink-0"
            title="Close Quiz"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quiz Progress Bar (only while taking quiz) */}
        {status === 'ready' && isAuthenticated && questions.length > 0 && (
          <div className="px-5 py-3 bg-white border-b border-[#CBD5CE]/40 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-forest">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="font-mono text-sage-dark font-semibold">
                {answeredCount}/{questions.length} answered ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-palesage overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sage to-emerald-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {errorMsg && status === 'ready' && (
            <div className="p-3 rounded-xl bg-terracotta/10 border border-terracotta/30 text-xs text-terracotta-dark flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {status === 'loading' && (
            <div className="py-16 text-center space-y-3">
              <div className="w-10 h-10 border-3 border-sage border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-medium text-forest/70">Loading Unit Quiz...</p>
            </div>
          )}

          {status === 'submitting' && (
            <div className="py-16 text-center space-y-3">
              <div className="w-10 h-10 border-3 border-terracotta border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-bold text-forest">Grading your answers &amp; calculating XP...</p>
            </div>
          )}

          {status === 'error' && (
            <div className="py-12 px-6 text-center bg-white rounded-2xl border border-[#CBD5CE]/70 space-y-3 max-w-md mx-auto">
              <HelpCircle className="w-10 h-10 text-forest/35 mx-auto" />
              <h3 className="text-base font-bold text-forest">Quiz Unavailable</h3>
              <p className="text-xs text-forest/70">{errorMsg}</p>
            </div>
          )}

          {status === 'ready' && !isAuthenticated && (
            <div className="py-10 px-6 text-center bg-white rounded-2xl border border-[#CBD5CE]/70 space-y-4 max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-sage/15 text-sage flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-forest">Sign in to Take This Unit Quiz</h3>
                <p className="text-xs text-forest/70 leading-relaxed">
                  Log in with your free Student Account to attempt this <strong>{questions.length}-question</strong> quiz, get instant explanations, and earn <strong>+20 XP + bonus per correct answer</strong> on your personal dashboard!
                </p>
              </div>
              <button
                onClick={() => {
                  onClose();
                  openAuthModal('login', 'Log in to take this Unit Quiz and earn XP!');
                }}
                className="px-5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold shadow-sm"
              >
                Student Login / Register
              </button>
            </div>
          )}

          {status === 'ready' && isAuthenticated && activeQ && (
            <div className="space-y-5">
              {/* Previous Best Notice */}
              {quiz?.bestAttempt && (
                <div className="px-3.5 py-2 rounded-xl bg-palesage border border-sage/30 text-xs text-forest flex items-center justify-between">
                  <span>Your previous best score:</span>
                  <strong className="font-mono text-sage-dark">
                    {quiz.bestAttempt.score}/{quiz.bestAttempt.total_questions} ({quiz.bestAttempt.accuracy_percent}%)
                  </strong>
                </div>
              )}

              {/* Question Card */}
              <div className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/70 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm sm:text-base font-bold text-forest leading-relaxed">
                    <span className="text-sage font-mono mr-2">Q{currentIdx + 1}.</span>
                    {activeQ.question}
                  </h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${difficultyStyles[activeQ.difficulty] || difficultyStyles.Moderate}`}>
                    {activeQ.difficulty || 'Moderate'}
                  </span>
                </div>

                {/* Options */}
                <div className="space-y-2.5">
                  {(activeQ.options || []).map((opt, oIdx) => {
                    const selected = answers[String(activeQ.id)] === oIdx;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => handleSelectOption(activeQ.id, oIdx)}
                        className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-3 transition-all ${
                          selected
                            ? 'bg-sage text-white border-sage shadow-sm'
                            : 'bg-alabaster text-forest border-[#CBD5CE]/80 hover:bg-palesage hover:border-sage/50'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 ${
                            selected ? 'bg-white/20 text-white' : 'bg-white border border-[#CBD5CE] text-forest'
                          }`}
                        >
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Jump Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {questions.map((q, idx) => {
                  const answered = answers[String(q.id)] !== undefined;
                  const active = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`w-8 h-8 rounded-lg font-mono text-xs font-bold border transition-all ${
                        active
                          ? 'bg-forest text-white border-forest scale-105'
                          : answered
                            ? 'bg-sage/20 text-sage-dark border-sage/40'
                            : 'bg-white text-forest/60 border-[#CBD5CE] hover:bg-palesage'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Instant Graded Results Screen */}
          {status === 'results' && result && (
            <div className="space-y-5">
              {/* Score Hero Card */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-forest via-[#24382D] to-sage-dark text-alabaster flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
                    <Trophy className="w-3.5 h-3.5 text-amber-300" />
                    {result.accuracyPercent >= 80
                      ? 'Excellent! Exam Ready!'
                      : result.accuracyPercent >= 50
                        ? 'Good Effort! Keep Revising'
                        : 'Needs Practice — Review PDF Notes'}
                  </div>
                  <div className="text-3xl font-extrabold font-mono">
                    {result.score} / {result.totalQuestions}{' '}
                    <span className="text-lg font-semibold text-alabaster/80">
                      ({result.accuracyPercent}%)
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start sm:items-end gap-2">
                  {result.pointsAdded > 0 ? (
                    <span className="px-3.5 py-1.5 rounded-full bg-amber-400 text-forest font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm">
                      <Award className="w-4 h-4" />
                      +{result.pointsAdded} XP Earned!
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-white/15 text-alabaster/85 text-xs font-medium">
                      Beat your best score to earn bonus XP!
                    </span>
                  )}
                  <button
                    onClick={loadQuiz}
                    className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retake Quiz
                  </button>
                </div>
              </div>

              {/* Question-by-Question Explanations */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-forest">
                  Answer Review &amp; Simple Explanations
                </h3>
                {(result.questions || []).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className={`p-4 rounded-2xl border space-y-2.5 ${
                      item.isCorrect
                        ? 'bg-emerald-50/60 border-sage/40'
                        : 'bg-terracotta/5 border-terracotta/40'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                      )}
                      <h4 className="text-xs sm:text-sm font-bold text-forest leading-snug">
                        Q{idx + 1}. {item.question}
                      </h4>
                    </div>

                    <div className="pl-7 space-y-1 text-xs">
                      <p>
                        <strong className="text-sage-dark">Correct Answer:</strong>{' '}
                        <span className="text-forest font-semibold">
                          {String.fromCharCode(65 + item.correctIndex)}. {item.options[item.correctIndex]}
                        </span>
                      </p>
                      {!item.isCorrect && (
                        <p>
                          <strong className="text-terracotta-dark">Your Answer:</strong>{' '}
                          <span className="text-forest/80">
                            {item.selectedIndex >= 0
                              ? `${String.fromCharCode(65 + item.selectedIndex)}. ${item.options[item.selectedIndex]}`
                              : 'Not answered'}
                          </span>
                        </p>
                      )}
                      {item.explanation && (
                        <p className="mt-1.5 p-2.5 rounded-xl bg-white/80 border border-[#CBD5CE]/60 text-forest/85 leading-relaxed">
                          <strong>Explanation:</strong> {item.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 bg-palesage/80 border-t border-[#CBD5CE]/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {status === 'ready' && isAuthenticated && (
              <>
                <button
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  disabled={currentIdx === 0}
                  className="px-3 py-2 rounded-xl bg-white border border-[#CBD5CE] disabled:opacity-40 text-xs font-semibold text-forest flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </button>
                <button
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  disabled={currentIdx >= questions.length - 1}
                  className="px-3 py-2 rounded-xl bg-white border border-[#CBD5CE] disabled:opacity-40 text-xs font-semibold text-forest flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            {status === 'results' && onOpenPdf && (
              <button
                onClick={() => onOpenPdf(resource)}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#CBD5CE] text-xs font-semibold text-forest flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-sage" />
                Open PDF Notes
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {status === 'ready' && isAuthenticated ? (
              <button
                onClick={handleSubmit}
                className="px-5 py-2 rounded-xl bg-terracotta hover:bg-terracotta-dark text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Quiz
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white border border-[#CBD5CE] text-xs font-semibold text-forest"
              >
                Close
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
