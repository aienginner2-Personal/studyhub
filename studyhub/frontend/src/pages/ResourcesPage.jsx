import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Search, BookOpen, Download, Eye, Filter, Calendar, 
  Layers, CheckCircle, Clock, FileText, ChevronRight
} from 'lucide-react';

export default function ResourcesPage({ onSelectResource }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  
  // Filter States
  const [selectedYear, setSelectedYear] = useState('2'); // Default to 2nd Year
  const [selectedDept, setSelectedDept] = useState('all'); // 'all', 'cse', 'aiml'
  const [selectedCategory, setSelectedCategory] = useState('all'); // 'all', 'notes', 'practical', 'assignment', 'important_questions'
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Data States
  const [academicYears, setAcademicYears] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [resources, setResources] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load Academic Years & Subjects on Mount
  useEffect(() => {
    async function loadMeta() {
      try {
        const [yearsRes, subjectsRes] = await Promise.all([
          api.getAcademicYears(),
          api.getSubjects()
        ]);
        if (yearsRes.success) setAcademicYears(yearsRes.years);
        if (subjectsRes.success) setSubjects(subjectsRes.subjects);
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
        const res = await api.getResources({
          year: selectedYear,
          department: selectedDept,
          category: selectedCategory,
          subject_id: selectedSubject,
          search: searchQuery
        });

        if (res.success && res.resources) {
          setResources(res.resources);
        }
      } catch (err) {
        console.error('Error fetching resources:', err);
      } finally {
        setIsLoading(false);
      }
    }

    const timer = setTimeout(() => {
      fetchFilteredResources();
    }, 200);

    return () => clearTimeout(timer);
  }, [selectedYear, selectedDept, selectedCategory, selectedSubject, searchQuery]);

  // Handle Protected Download
  const handleDownload = async (resource) => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Please log in to download this protected educational material.');
      return;
    }

    try {
      await api.downloadResourceFile(resource.id, `${resource.title}.pdf`);
    } catch (err) {
      alert('Download error: ' + err.message);
    }
  };

  // Filter subjects available for current year
  const availableSubjects = subjects.filter(s => s.year === parseInt(selectedYear, 10));

  return (
    <div className="space-y-8 animate-fadeIn pb-16">
      
      {/* Page Header */}
      <div className="bg-palesage/60 rounded-3xl p-6 sm:p-10 border border-[#CBD5CE]/50">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage/15 text-xs font-semibold text-sage-dark">
            <BookOpen className="w-3.5 h-3.5" />
            Curriculum Resources
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-forest tracking-tight">
            Academic Study Materials
          </h1>
          <p className="text-sm sm:text-base text-forest/75 leading-relaxed">
            Filter by academic year, branch specialization, subject syllabus, and resource categories.
          </p>
        </div>
      </div>

      {/* 1. ACADEMIC YEAR SELECTOR TABS */}
      <div className="space-y-3">
        <label className="text-xs font-bold uppercase tracking-wider text-forest/70 block">
          Select Academic Year
        </label>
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
                className={`p-4 rounded-2xl text-left border transition-all ${
                  isSelected
                    ? 'bg-sage text-alabaster border-sage shadow-md scale-[1.01]'
                    : 'bg-white text-forest border-[#CBD5CE]/60 hover:bg-palesage/60'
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
      <div className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-4">
        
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
              <option value="all">All Year {selectedYear} Subjects</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  [{sub.code}] {sub.name} (Sem {sub.semester})
                </option>
              ))}
            </select>
          </div>
        </div>

      </div>

      {/* 3. RESOURCE CARDS GRID */}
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
              Try adjusting your branch selection, search term, or select another academic year.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {resources.map((res) => (
              <div
                key={res.id}
                className="p-5 rounded-2xl bg-white border border-[#CBD5CE]/60 flex flex-col justify-between hover:shadow-md hover:border-sage/50 transition-all duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-palesage border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest">
                      {res.subject_code}
                    </span>
                    <div className="flex items-center gap-1.5">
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

                <div className="pt-4 mt-3 border-t border-[#CBD5CE]/40 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onSelectResource(res)}
                    className="px-3 py-1.5 rounded-lg bg-palesage hover:bg-palesage/80 border border-[#CBD5CE] text-xs font-medium text-forest flex items-center gap-1 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    onClick={() => handleDownload(res)}
                    className="px-3.5 py-1.5 rounded-lg bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold flex items-center gap-1 transition-colors shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
