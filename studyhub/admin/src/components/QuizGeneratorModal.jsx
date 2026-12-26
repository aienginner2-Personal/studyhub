import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { adminApi } from '../services/adminApi';
import {
  X, Sparkles, CheckCircle2, Trash2, RefreshCw, Save, AlertCircle, BookOpen
} from 'lucide-react';

export default function QuizGeneratorModal({ resource, onClose, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [quizTitle, setQuizTitle] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [modelUsed, setModelUsed] = useState('');
  const [questions, setQuestions] = useState([]);
  const [hasQuiz, setHasQuiz] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadExisting() {
      setLoading(true);
      setErrorMsg('');
      setStatusMsg('');
      try {
        const res = await adminApi.getQuizByResource(resource.id);
        if (!active) return;
        if (res.success && res.quiz) {
          setHasQuiz(true);
          setQuizTitle(res.quiz.title || `${resource.subject_code} Quiz`);
          setIsPublished(Boolean(res.quiz.is_published));
          setModelUsed(res.quiz.model_used || '');
          setQuestions(Array.isArray(res.quiz.questions) ? res.quiz.questions : []);
        } else {
          setHasQuiz(false);
          setQuizTitle(`${resource.subject_code} ${resource.unit_number ? `Unit ${resource.unit_number}` : ''} Quiz`.replace(/\s+/g, ' ').trim());
          setQuestions([]);
        }
      } catch (err) {
        if (active) setErrorMsg(err.message || 'Failed to load existing quiz.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadExisting();
    return () => { active = false; };
  }, [resource]);

  const handleGenerate = async () => {
    setGenerating(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await adminApi.generateQuiz(resource.id, questionCount, difficulty);
      if (res.success && res.quiz) {
        setHasQuiz(true);
        setQuizTitle(res.quiz.title || quizTitle);
        setIsPublished(Boolean(res.quiz.is_published));
        setModelUsed(res.quiz.model_used || '');
        setQuestions(Array.isArray(res.quiz.questions) ? res.quiz.questions : []);
        setStatusMsg(res.message || 'AI Quiz generated & saved!');
        if (onSaved) onSaved();
      } else {
        setErrorMsg(res.message || 'Quiz generation failed.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error contacting Gemini AI.');
    } finally {
      setGenerating(false);
    }
  };

  const handleQuestionChange = (idx, field, value) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, [field]: value } : q)));
  };

  const handleOptionChange = (qIdx, oIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...(q.options || ['', '', '', ''])];
        nextOpts[oIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleRemoveQuestion = (idx) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (questions.length === 0) {
      setErrorMsg('Quiz must have at least 1 question.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await adminApi.updateQuiz(resource.id, {
        title: quizTitle,
        questions,
        is_published: isPublished,
        unit_number: resource.unit_number || null
      });
      if (res.success) {
        setStatusMsg('Quiz changes saved & updated for students!');
        if (onSaved) onSaved();
      } else {
        setErrorMsg(res.message || 'Failed to save quiz.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Save error.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuiz = async () => {
    if (!window.confirm('Delete this AI quiz permanently?')) return;
    try {
      const res = await adminApi.deleteQuiz(resource.id);
      if (res.success) {
        setHasQuiz(false);
        setQuestions([]);
        setStatusMsg('Quiz deleted.');
        if (onSaved) onSaved();
      } else {
        setErrorMsg(res.message || 'Delete failed.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Delete error.');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-forest/60 backdrop-blur-[2px] animate-fadeIn"
      onClick={(e) => { if (e.target === e.currentTarget && !generating) onClose(); }}
    >
      <div className="bg-alabaster rounded-3xl shadow-2xl border border-[#CBD5CE]/70 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-forest via-[#24382D] to-sage-dark text-alabaster flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-amber-200">
                  AI Unit Quiz Generator
                </span>
                {resource.unit_number && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
                    Unit {resource.unit_number}
                  </span>
                )}
                {modelUsed && (
                  <span className="text-[10px] text-alabaster/75 font-mono">
                    {modelUsed}
                  </span>
                )}
              </div>
              <h3 className="font-bold text-sm sm:text-base truncate mt-0.5">{resource.title}</h3>
              <p className="text-[11px] text-alabaster/75 font-mono truncate">
                {resource.subject_code} • {resource.subject_name} • {resource.file_size}
              </p>
            </div>
          </div>

          <button onClick={onClose} className="p-2 rounded-xl text-alabaster/80 hover:text-white hover:bg-white/15 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-terracotta/10 border border-terracotta/30 text-xs text-terracotta-dark flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {statusMsg && (
            <div className="p-3 rounded-xl bg-sage/15 border border-sage/30 text-xs text-sage-dark font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center space-y-2 text-forest/65">
              <div className="w-8 h-8 border-2 border-sage border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs">Checking saved quiz...</p>
            </div>
          ) : generating ? (
            <div className="py-16 text-center space-y-4 bg-white rounded-2xl border border-[#CBD5CE]/60 p-6">
              <div className="w-12 h-12 border-3 border-sage border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="space-y-1 max-w-md mx-auto">
                <p className="text-sm font-bold text-forest">
                  Gemini AI is creating {questionCount} MCQs from this PDF...
                </p>
                <p className="text-xs text-forest/65">
                  Reading notes, formulas, and generating answers + explanations. Usually takes 5–25 seconds with Gemini AI.
                </p>
              </div>
            </div>
          ) : !hasQuiz ? (
            <div className="py-12 px-6 text-center bg-white rounded-2xl border border-[#CBD5CE]/70 space-y-5 max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-sage/15 text-sage flex items-center justify-center mx-auto">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-forest">No AI Quiz Created Yet</h4>
                <p className="text-xs text-forest/70 leading-relaxed">
                  Click below to generate university-level MCQs directly from <strong>{resource.title}</strong> using Gemini AI. You can review and edit every question before students see it.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs font-semibold text-forest">Questions:</span>
                {[5, 10, 12, 15].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      questionCount === cnt
                        ? 'bg-sage text-white border-sage'
                        : 'bg-alabaster text-forest border-[#CBD5CE] hover:bg-palesage'
                    }`}
                  >
                    {cnt} MCQs
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs font-semibold text-forest">Difficulty:</span>
                {['Mixed', 'Easy', 'Moderate', 'Hard'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-colors ${
                      difficulty === level
                        ? 'bg-forest text-white border-forest'
                        : 'bg-alabaster text-forest border-[#CBD5CE] hover:bg-palesage'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>

              <button
                onClick={handleGenerate}
                className="px-6 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Generate AI Quiz with Gemini
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Top Editor Controls */}
              <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-forest/70 uppercase mb-1">Quiz Title</label>
                  <input
                    type="text"
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#CBD5CE] bg-alabaster focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-palesage border border-[#CBD5CE] text-xs font-semibold text-forest cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-sage w-4 h-4"
                  />
                  Published (Student Visible)
                </label>

                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(parseInt(e.target.value, 10))}
                    className="px-2 py-2 rounded-xl border border-[#CBD5CE] text-xs bg-white"
                  >
                    <option value={5}>5Q</option>
                    <option value={10}>10Q</option>
                    <option value={12}>12Q</option>
                    <option value={15}>15Q</option>
                  </select>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="px-2 py-2 rounded-xl border border-[#CBD5CE] text-xs bg-white"
                  >
                    <option value="Mixed">Mixed</option>
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Hard">Hard</option>
                  </select>
                  <button
                    onClick={handleGenerate}
                    className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-900 text-xs font-semibold flex items-center gap-1.5"
                    title="Regenerate fresh MCQs from PDF"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                </div>
              </div>

              {/* Questions Review Cards */}
              <div className="space-y-3">
                {questions.map((q, qIdx) => (
                  <div key={qIdx} className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-forest text-alabaster font-mono text-[11px] font-bold shrink-0 mt-0.5">
                        Q{qIdx + 1}
                      </span>
                      <textarea
                        rows={2}
                        value={q.question}
                        onChange={(e) => handleQuestionChange(qIdx, 'question', e.target.value)}
                        className="flex-1 px-2.5 py-1.5 text-xs font-semibold text-forest rounded-lg border border-[#CBD5CE] bg-alabaster"
                      />
                      <select
                        value={q.difficulty || 'Moderate'}
                        onChange={(e) => handleQuestionChange(qIdx, 'difficulty', e.target.value)}
                        className="px-2 py-1 text-[11px] rounded-lg border border-[#CBD5CE] bg-white shrink-0"
                      >
                        <option value="Easy">Easy</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Hard">Hard</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(qIdx)}
                        className="p-1.5 rounded-lg text-forest/50 hover:text-terracotta hover:bg-terracotta/10 shrink-0"
                        title="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-9">
                      {(q.options || ['', '', '', '']).map((opt, oIdx) => {
                        const isCorrect = Number(q.correctIndex) === oIdx;
                        return (
                          <div
                            key={oIdx}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border ${
                              isCorrect ? 'bg-sage/10 border-sage/50' : 'bg-alabaster border-[#CBD5CE]/60'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={isCorrect}
                              onChange={() => handleQuestionChange(qIdx, 'correctIndex', oIdx)}
                              className="accent-sage shrink-0"
                              title="Mark as correct option"
                            />
                            <span className="text-[11px] font-mono font-bold text-forest/70">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => handleOptionChange(qIdx, oIdx, e.target.value)}
                              className="flex-1 text-xs bg-transparent focus:outline-none text-forest"
                            />
                          </div>
                        );
                      })}
                    </div>

                    <div className="pl-9">
                      <label className="block text-[10px] font-bold uppercase text-forest/55 mb-1">
                        Simple Explanation (shown after student submits)
                      </label>
                      <input
                        type="text"
                        value={q.explanation || ''}
                        onChange={(e) => handleQuestionChange(qIdx, 'explanation', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#CBD5CE] bg-alabaster text-forest/85"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-palesage/80 border-t border-[#CBD5CE]/50 flex flex-wrap items-center justify-between gap-2">
          <div>
            {hasQuiz && !generating && (
              <button
                onClick={handleDeleteQuiz}
                className="px-3 py-2 rounded-xl border border-terracotta/40 text-terracotta hover:bg-terracotta/10 text-xs font-semibold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Quiz
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white border border-[#CBD5CE] text-xs font-semibold text-forest hover:bg-alabaster"
            >
              Close
            </button>
            {hasQuiz && !generating && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : `Save & Publish (${questions.length}Q)`}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
}
