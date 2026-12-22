import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TiltCard from '../components/TiltCard';
import { 
  Search, BookOpen, Download, Eye, Filter, Calendar, 
  Layers, CheckCircle, Clock, FileText, ChevronRight, Info, X, ExternalLink, Sparkles, Trophy
} from 'lucide-react';

export default function ResourcesPage({ onSelectResource, onOpenSummary, onOpenQuiz, quizRefreshKey = 0 }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  
  // Filter States - initialized from URL parameters if present
  const [selectedYear, setSelectedYear] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('year') || '1'; // Default to 1st Year
  });

  const [selectedDept, setSelectedDept] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('dept') || 'all'; // 'all', 'cse', 'aiml'
  });

  const [selectedCategory, setSelectedCategory] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('category') || 'all';
  });

  const [selectedSubject, setSelectedSubject] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('subject') || 'all';
  });

  const [selectedUnit, setSelectedUnit] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('unit') || 'all';
  });

  const [searchQuery, setSearchQuery] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('q') || '';
  });

  // Data States
  const [academicYears, setAcademicYears] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [resources, setResources] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showSyllabusModal, setShowSyllabusModal] = useState(false);
  const [cachedSummaryIds, setCachedSummaryIds] = useState(() => new Set());
  const [quizMap, setQuizMap] = useState({});

  useEffect(() => {
    api.getCachedSummaryIds().then((res) => {
      if (res?.success && Array.isArray(res.ids)) {
        setCachedSummaryIds(new Set(res.ids));
      }
    }).catch(() => {});
    api.getAvailableQuizzes().then((res) => {
      if (res?.success && Array.isArray(res.quizzes)) {
        const map = {};
        for (const q of res.quizzes) {
          map[q.resource_id] = q;
        }
        setQuizMap(map);
      }
    }).catch(() => {});
  }, [quizRefreshKey]);

  // Load Academic Years & Subjects on Mount
  useEffect(() => {
    async function loadMeta() {
      try {
        const [yearsRes, subjectsRes] = await Promise.all([
          api.getAcademicYears(),
          api.getSubjects()
        ]);
        if (yearsRes.success && yearsRes.years) setAcademicYears(yearsRes.years);
        if (subjectsRes.success && subjectsRes.subjects) setSubjects(subjectsRes.subjects);
      } catch (err) {
        console.error('Error loading metadata:', err);
      }
    }
    loadMeta();
  }, []);

  // Load Resources whenever filters change
  useEffect(() => {
    async function fetchFilteredResources() {
      setIsLoading(true);
      try {
        const filterParams = {
          year: selectedYear,
          department: selectedDept !== 'all' ? selectedDept : undefined,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          subject_id: selectedSubject !== 'all' ? selectedSubject : undefined,
          unit: selectedUnit !== 'all' ? selectedUnit : undefined,
          search: searchQuery.trim() || undefined
        };

        const res = await api.getResources(filterParams);

        if (res.success && res.resources) {
          setResources(res.resources);
        } else {
          setResources([]);
        }
      } catch (err) {
        console.error('Error fetching resources:', err);
        setResources([]);
      } finally {
        setIsLoading(false);
      }
    }

    const timer = setTimeout(() => {
      fetchFilteredResources();
    }, 150);

    return () => clearTimeout(timer);
  }, [selectedYear, selectedDept, selectedCategory, selectedSubject, selectedUnit, searchQuery]);

  // Handle Protected Download
  const handleDownload = async (resource) => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Please log in to download this protected educational material.');
      return;
    }

    try {
      await api.downloadResourceFile(resource.id, `${resource.title}.pdf`, null, resource.file_path);
    } catch (err) {
      alert('Download error: ' + err.message);
    }
  };

  // Filter subjects available for current year and branch
  const availableSubjects = subjects.filter(s => {
    const matchYear = String(s.year) === String(selectedYear);
    const matchDept = selectedDept === 'all' || s.department === 'both' || s.department === selectedDept;
    return matchYear && matchDept;
  });

  // Current selected subject details
  const currentSubjectInfo = selectedSubject !== 'all' 
    ? subjects.find(s => s.id === selectedSubject) 
    : null;

  return (
    <div className="space-y-8 animate-fadeIn pb-16">
      
      {/* Page Header */}
      <div className="relative overflow-hidden glass-3d rounded-[2rem] p-6 sm:p-10">
        <div aria-hidden="true" className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-sage/15 blur-3xl pointer-events-none" />
        <div className="relative max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/85 border border-sage/25 text-xs font-bold text-sage-dark shadow-xs">
            <BookOpen className="w-3.5 h-3.5 text-sage" />
            Curriculum Resources
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-forest tracking-tight">
            Academic Study Materials
          </h1>
          <p className="text-sm sm:text-base text-forest/75 leading-relaxed">
            Filter by academic year, branch specialization, subject syllabus, and resource categories.
          </p>
        </div>
      </div>

      {/* 1. ACADEMIC YEAR SELECTOR TABS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-forest/70 block">
            Select Academic Year
          </label>
          <button
            onClick={() => setShowSyllabusModal(true)}
            className="text-xs font-semibold text-sage hover:underline flex items-center gap-1"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Browse Year {selectedYear} Subjects &amp; Syllabus</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((yearNum) => {
            const isSelected = selectedYear === String(yearNum);
            return (
              <button
                key={yearNum}
                onClick={() => {
                  setSelectedYear(String(yearNum));
                  setSelectedSubject('all');
                }}
                className={`p-4 rounded-2xl text-left transition-all ${
                  isSelected
                    ? 'btn-3d-sage scale-[1.01]'
                    : 'btn-3d-light text-forest'
                }`}
              >
                <div className="text-lg font-bold">
                  {yearNum === 1 && '1st Year'}
                  {yearNum === 2 && '2nd Year'}
                  {yearNum === 3 && '3rd Year'}
                  {yearNum === 4 && '4th Year'}
                </div>
                <div className={`text-xs ${isSelected ? 'text-alabaster/80' : 'text-forest/60'}`}>
                  {yearNum === 1 && 'Sem 1 & 2'}
                  {yearNum === 2 && 'Sem 3 & 4'}
                  {yearNum === 3 && 'Sem 5 & 6'}
                  {yearNum === 4 && 'Sem 7 & 8'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. SECONDARY FILTERS: Branch, Category, Subject, Search */}
      <div className="p-5 sm:p-6 rounded-3xl glass-3d space-y-4">
        
        {/* Branch Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#CBD5CE]/40">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-forest">
            <span>Branch:</span>
            <div className="inline-flex rounded-lg bg-palesage p-1">
              <button
                onClick={() => setSelectedDept('all')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  selectedDept === 'all' ? 'bg-white text-forest shadow-xs' : 'text-forest/70 hover:text-forest'
                }`}
              >
                All Branches
              </button>
              <button
                onClick={() => setSelectedDept('cse')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  selectedDept === 'cse' ? 'bg-white text-forest shadow-xs' : 'text-forest/70 hover:text-forest'
                }`}
              >
                CSE Core
              </button>
              <button
                onClick={() => setSelectedDept('aiml')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  selectedDept === 'aiml' ? 'bg-white text-forest shadow-xs' : 'text-forest/70 hover:text-forest'
                }`}
              >
                CSE (AI &amp; ML)
              </button>
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-forest">
            <span>Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#CBD5CE] bg-white text-xs text-forest focus:outline-none focus:ring-2 focus:ring-sage/40"
            >
              <option value="all">All Categories</option>
              <option value="notes">Notes (PDF)</option>
              <option value="practical">Practical Files (PDF)</option>
              <option value="assignment">Assignments</option>
              <option value="important_questions">Important Questions</option>
              <option value="pyq">University PYQs</option>
              <option value="other">Other Materials</option>
            </select>
          </div>
        </div>

        {/* Search & Subject Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-forest/40" />
            <input
              type="text"
              placeholder="Filter by keyword, topic, or subject code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-[#CBD5CE] focus:outline-none focus:ring-2 focus:ring-sage/40 bg-white"
            />
          </div>

          <div>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
            >
              <option value="all">All Year {selectedYear} Subjects ({availableSubjects.length})</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  [{sub.code}] {sub.name} (Sem {sub.semester})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Unit-Wise Filter Pills (Unit 1 - Unit 5) */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#CBD5CE]/40">
          <span className="text-xs font-semibold text-forest flex items-center gap-1 mr-1">
            <Layers className="w-3.5 h-3.5 text-sage" />
            Unit:
          </span>
          {[
            { value: 'all', label: 'All Units' },
            { value: '1', label: 'Unit 1' },
            { value: '2', label: 'Unit 2' },
            { value: '3', label: 'Unit 3' },
            { value: '4', label: 'Unit 4' },
            { value: '5', label: 'Unit 5' }
          ].map((u) => {
            const active = selectedUnit === u.value;
            return (
              <button
                key={u.value}
                onClick={() => setSelectedUnit(u.value)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'btn-3d-sage'
                    : 'btn-3d-light text-forest/80'
                }`}
              >
                {u.label}
              </button>
            );
          })}
        </div>

      </div>

      {/* 3. DEDICATED SUBJECT INFO CARD (When a specific subject is selected) */}
      {currentSubjectInfo && (
        <div className="p-6 rounded-3xl bg-palesage/90 border border-sage/40 space-y-3 animate-fadeIn">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-forest text-alabaster font-mono text-xs font-bold">
                  {currentSubjectInfo.code}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-sage/20 text-sage-dark font-semibold">
                  Semester {currentSubjectInfo.semester} • Year {currentSubjectInfo.year}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-white border border-[#CBD5CE] text-forest/80 font-medium">
                  {currentSubjectInfo.department === 'both' ? 'CSE Core & AI/ML' : currentSubjectInfo.department.toUpperCase()}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-forest">
                {currentSubjectInfo.name}
              </h2>
            </div>

            <button
              onClick={() => setSelectedSubject('all')}
              className="px-3 py-1.5 rounded-xl bg-white border border-[#CBD5CE] text-xs font-semibold text-forest hover:bg-palesage flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5 text-forest/60" />
              <span>Show All Subjects</span>
            </button>
          </div>

          <div className="pt-2 text-xs text-forest/80 leading-relaxed border-t border-[#CBD5CE]/40">
            <strong>Subject Description &amp; Syllabus:</strong>{' '}
            <span>{currentSubjectInfo.description || 'Full university syllabus module notes, tutorial sheets, and previous year question archives.'}</span>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-forest/70 pt-1">
            <span>Documents for this subject: <strong className="text-forest font-bold">{resources.length}</strong></span>
          </div>
        </div>
      )}

      {/* 4. RESOURCE CARDS GRID */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-forest/70 px-1">
          <span>Found <strong>{resources.length}</strong> matching document(s)</span>
          <span>Compulsory login required for PDF downloads</span>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-forest/60">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
            <p className="text-xs">Loading educational resources...</p>
          </div>
        ) : resources.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl border border-[#CBD5CE]/60 p-8 space-y-3">
            <BookOpen className="w-10 h-10 text-forest/30 mx-auto" />
            <h3 className="text-base font-bold text-forest">No documents match this filter</h3>
            <p className="text-xs text-forest/60 max-w-sm mx-auto">
              {selectedSubject !== 'all' 
                ? 'No documents have been uploaded for this specific subject yet. Try selecting another subject or viewing all subjects.'
                : 'Try adjusting your branch selection, search term, or select another academic year.'}
            </p>
            {selectedSubject !== 'all' && (
              <button
                onClick={() => setSelectedSubject('all')}
                className="mt-2 px-4 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold"
              >
                View All Year {selectedYear} Documents
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {resources.map((res) => (
              <TiltCard
                key={res.id}
                maxTilt={4}
                className="p-5 rounded-3xl surface-3d flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-palesage border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest">
                      {res.subject_code}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {res.unit_number && (
                        <span className="px-2 py-0.5 rounded-full bg-forest text-alabaster font-mono font-bold text-[10px]">
                          UNIT {res.unit_number}
                        </span>
                      )}
                      {res.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-terracotta/15 text-terracotta font-semibold text-[10px]">
                          {res.badge}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-sage/15 text-sage font-semibold text-[10px] uppercase">
                        {res.category}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-forest text-sm line-clamp-2 leading-snug">
                      {res.title}
                    </h3>
                    <p className="text-xs text-forest/60 font-medium mt-0.5">
                      {res.subject_name}
                    </p>
                  </div>

                  <p className="text-xs text-forest/70 line-clamp-2 leading-relaxed">
                    {res.description || 'Verified course resource for exam preparation.'}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] text-forest/60 pt-1 font-mono">
                    <span>Year {res.year}</span>
                    <span>•</span>
                    <span>Sem {res.semester}</span>
                    <span>•</span>
                    <span>{res.file_size}</span>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-[#CBD5CE]/40 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => onSelectResource(res)}
                    className="px-2.5 py-1.5 rounded-xl btn-3d-light text-xs font-bold text-forest flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-sage" />
                    Preview
                  </button>
                  {onOpenSummary && (
                    <button
                      onClick={() => onOpenSummary(res)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all border ${
                        cachedSummaryIds.has(res.id)
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-900 shadow-[0_3px_0_rgba(217,119,6,0.22)] hover:-translate-y-0.5'
                          : 'btn-3d-light text-sage-dark border-sage/40'
                      }`}
                      title={cachedSummaryIds.has(res.id) ? 'Instant cached AI Summary ready!' : 'Summarize this PDF with AI'}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Summary
                    </button>
                  )}
                  <button
                    onClick={() => handleDownload(res)}
                    className="px-2.5 py-1.5 rounded-xl btn-3d-sage text-xs font-bold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                </div>
                {onOpenQuiz && (
                  quizMap[res.id] ? (
                    <button
                      onClick={() => onOpenQuiz(res)}
                      className="mt-3 w-full py-2 px-3 rounded-xl btn-3d-terra text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      Take {res.unit_number ? `Unit ${res.unit_number} ` : ''}Quiz ({quizMap[res.id].question_count} MCQs)
                    </button>
                  ) : (
                    <button
                      onClick={() => onOpenQuiz(res)}
                      className="mt-3 w-full py-2 px-3 rounded-xl btn-3d-light border-sage/40 text-sage-dark text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-terracotta" />
                      Generate {res.unit_number ? `Unit ${res.unit_number} ` : ''}AI Quiz
                    </button>
                  )
                )}
              </TiltCard>
            ))}
          </div>
        )}
      </div>

      {/* 5. SYLLABUS & SUBJECTS OVERVIEW MODAL */}
      {showSyllabusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-alabaster rounded-3xl shadow-2xl border border-[#CBD5CE]/60 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="bg-palesage p-5 border-b border-[#CBD5CE]/40 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-forest text-lg">Year {selectedYear} Curriculum Subjects</h3>
                <p className="text-xs text-forest/65">Full course titles, codes, and syllabus descriptions.</p>
              </div>
              <button
                onClick={() => setShowSyllabusModal(false)}
                className="p-2 rounded-xl text-forest/60 hover:text-forest hover:bg-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {availableSubjects.map((sub) => (
                <div 
                  key={sub.id}
                  className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 hover:border-sage/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-palesage border border-[#CBD5CE] text-forest">
                        {sub.code}
                      </span>
                      <span className="text-xs text-sage font-semibold">
                        Semester {sub.semester}
                      </span>
                      <span className="text-[10px] text-forest/60 uppercase">
                        {sub.department === 'both' ? 'CSE & AIML' : sub.department}
                      </span>
                    </div>
                    <h4 className="font-bold text-forest text-sm">{sub.name}</h4>
                    <p className="text-xs text-forest/70">{sub.description || 'Core engineering syllabus module.'}</p>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedSubject(sub.id);
                      setShowSyllabusModal(false);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold shrink-0 transition-colors"
                  >
                    Select Subject
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
