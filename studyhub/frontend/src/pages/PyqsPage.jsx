import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TiltCard from '../components/TiltCard';
import { 
  HelpCircle, Download, Eye, Calendar, BookOpen, 
  Search, CheckCircle, FileText, Sparkles
} from 'lucide-react';

export default function PyqsPage({ onSelectResource, onOpenSummary, onOpenQuiz }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  
  // Filter states
  const [selectedExamYear, setSelectedExamYear] = useState('all'); // 2024, 2023, 2022
  const [selectedSemester, setSelectedSemester] = useState('all'); // 1 through 8
  const [selectedDept, setSelectedDept] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Data states
  const [pyqs, setPyqs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cachedSummaryIds, setCachedSummaryIds] = useState(() => new Set());

  useEffect(() => {
    api.getCachedSummaryIds().then((res) => {
      if (res?.success && Array.isArray(res.ids)) {
        setCachedSummaryIds(new Set(res.ids));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    async function loadPyqs() {
      setIsLoading(true);
      try {
        const res = await api.getResources({
          category: 'pyq',
          semester: selectedSemester,
          department: selectedDept,
          search: searchQuery
        });

        if (res.success && res.resources) {
          let list = res.resources;
          if (selectedExamYear !== 'all') {
            list = list.filter(p => p.exam_year === parseInt(selectedExamYear, 10));
          }
          setPyqs(list);
        }
      } catch (err) {
        console.error('Error fetching PYQs:', err);
      } finally {
        setIsLoading(false);
      }
    }

    const timer = setTimeout(loadPyqs, 150);
    return () => clearTimeout(timer);
  }, [selectedExamYear, selectedSemester, selectedDept, searchQuery]);

  const handleDownload = async (pyq) => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Please log in to download previous year examination papers.');
      return;
    }

    try {
      await api.downloadResourceFile(pyq.id, `${pyq.title}.pdf`, null, pyq.file_path);
    } catch (err) {
      alert('Download error: ' + err.message);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-16">
      
      {/* Header Banner */}
      <div className="relative overflow-hidden glass-3d rounded-[2rem] p-6 sm:p-10">
        <div aria-hidden="true" className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-terracotta/15 blur-3xl pointer-events-none" />
        <div className="relative max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/85 border border-terracotta/25 text-xs font-bold text-terracotta-dark shadow-xs">
            <HelpCircle className="w-3.5 h-3.5 text-terracotta" />
            University Question Archive
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-forest tracking-tight">
            Previous Year Question Papers (PYQs)
          </h1>
          <p className="text-sm sm:text-base text-forest/75 leading-relaxed">
            Access Mid-Semester and End-Semester university exam question papers organized by exam year, semester, and engineering branch.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-5 sm:p-6 rounded-3xl glass-3d space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          
          {/* Exam Year Filter */}
          <div>
            <label className="block text-xs font-semibold text-forest mb-1">
              Examination Year
            </label>
            <select
              value={selectedExamYear}
              onChange={(e) => setSelectedExamYear(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
            >
              <option value="all">All Exam Years</option>
              <option value="2024">2024 Papers</option>
              <option value="2023">2023 Papers</option>
              <option value="2022">2022 Papers</option>
              <option value="2021">2021 Papers</option>
            </select>
          </div>

          {/* Semester Filter */}
          <div>
            <label className="block text-xs font-semibold text-forest mb-1">
              Semester
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
            >
              <option value="all">All Semesters</option>
              <option value="1">Semester 1 (1st Year)</option>
              <option value="2">Semester 2 (1st Year)</option>
              <option value="3">Semester 3 (2nd Year)</option>
              <option value="4">Semester 4 (2nd Year)</option>
              <option value="5">Semester 5 (3rd Year)</option>
              <option value="6">Semester 6 (3rd Year)</option>
              <option value="7">Semester 7 (4th Year)</option>
              <option value="8">Semester 8 (4th Year)</option>
            </select>
          </div>

          {/* Branch Filter */}
          <div>
            <label className="block text-xs font-semibold text-forest mb-1">
              Branch Stream
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
            >
              <option value="all">All Streams</option>
              <option value="cse">CSE Core</option>
              <option value="aiml">CSE (AI &amp; ML)</option>
            </select>
          </div>

          {/* Search Box */}
          <div>
            <label className="block text-xs font-semibold text-forest mb-1">
              Search Question Paper
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-forest/40" />
              <input
                type="text"
                placeholder="Subject name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
              />
            </div>
          </div>

        </div>
      </div>

      {/* PYQ Cards List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-forest/70 px-1">
          <span>Found <strong>{pyqs.length}</strong> official question papers</span>
          <span>Verified university formats with answer keys</span>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-forest/60">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
            <p className="text-xs">Loading university question papers...</p>
          </div>
        ) : pyqs.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl border border-[#CBD5CE]/60 p-8 space-y-3">
            <HelpCircle className="w-10 h-10 text-forest/30 mx-auto" />
            <h3 className="text-base font-bold text-forest">No Question Papers Found</h3>
            <p className="text-xs text-forest/60 max-w-sm mx-auto">
              Please adjust your filters or request this question paper through our Feedback page.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pyqs.map((paper) => (
              <TiltCard
                key={paper.id}
                maxTilt={4}
                className="p-5 rounded-3xl surface-3d flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-palesage border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest">
                      {paper.subject_code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {paper.exam_year && (
                        <span className="px-2 py-0.5 rounded-full bg-forest text-alabaster font-mono font-bold text-[10px]">
                          {paper.exam_year}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-terracotta/15 text-terracotta font-semibold text-[10px]">
                        {paper.exam_type || 'Exam Paper'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-forest text-sm line-clamp-2 leading-snug">
                      {paper.title}
                    </h3>
                    <p className="text-xs text-forest/60 font-medium mt-0.5">
                      {paper.subject_name}
                    </p>
                  </div>

                  <p className="text-xs text-forest/70 line-clamp-2 leading-relaxed">
                    {paper.description || 'Official question paper with question bank classifications.'}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] text-forest/60 pt-1 font-mono">
                    <span>Year {paper.year}</span>
                    <span>•</span>
                    <span>Sem {paper.semester}</span>
                    <span>•</span>
                    <span>{paper.file_size}</span>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-[#CBD5CE]/40 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => onSelectResource(paper)}
                    className="px-2.5 py-1.5 rounded-xl btn-3d-light text-xs font-bold text-forest flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-sage" />
                    Preview
                  </button>
                  {onOpenSummary && (
                    <button
                      onClick={() => onOpenSummary(paper)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all border ${
                        cachedSummaryIds.has(paper.id)
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-900 shadow-[0_3px_0_rgba(217,119,6,0.22)] hover:-translate-y-0.5'
                          : 'btn-3d-light text-sage-dark border-sage/40'
                      }`}
                      title="Analyze this PYQ with Gemini AI"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Summary
                    </button>
                  )}
                  <button
                    onClick={() => handleDownload(paper)}
                    className="px-3 py-1.5 rounded-xl btn-3d-sage text-xs font-bold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                </div>
                {onOpenQuiz && (
                  <button
                    onClick={() => onOpenQuiz(paper)}
                    className="mt-3 w-full py-2 px-3 rounded-xl btn-3d-light border-sage/40 text-sage-dark text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-terracotta" />
                    Practice AI Quiz
                  </button>
                )}
              </TiltCard>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
