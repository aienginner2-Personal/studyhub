import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Search, BookOpen, FileCheck, HelpCircle, Download, Eye, 
  Users, TrendingUp, Sparkles, ArrowRight, ShieldCheck, FileText, CheckCircle2
} from 'lucide-react';

export default function HomePage({ onSelectResource, onNavigate }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [stats, setStats] = useState({ totalStudents: 0, totalResources: 0, totalDownloads: 0, totalVisits: 0 });
  const [latestResources, setLatestResources] = useState([]);
  const [popularResources, setPopularResources] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadHomeData() {
      try {
        const results = await Promise.allSettled([
          api.getPortalStats(),
          api.getResources({ limit: 20 })
        ]);

        const statsResult = results[0];
        const resourcesResult = results[1];

        if (statsResult.status === 'fulfilled' && statsResult.value.success) {
          setStats(statsResult.value.stats);
        }

        if (resourcesResult.status === 'fulfilled' && resourcesResult.value.success && resourcesResult.value.resources) {
          const all = resourcesResult.value.resources;
          setLatestResources(all.slice(0, 6));
          const sortedByDownloads = [...all].sort((a, b) => (b.downloads_count || 0) - (a.downloads_count || 0));
          setPopularResources(sortedByDownloads.slice(0, 4));
        }
      } catch (err) {
        console.error('Failed to load home page data:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadHomeData();
  }, []);

  const handleDownload = async (resource) => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Please log in to download this protected PDF.');
      return;
    }
    try {
      await api.downloadResourceFile(resource.id, `${resource.title}.pdf`);
    } catch (err) {
      alert('Download error: ' + err.message);
    }
  };

  return (
    <div className="space-y-16 animate-fadeIn pb-12">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-16 md:py-20 bg-gradient-to-b from-palesage/50 to-alabaster rounded-3xl border border-[#CBD5CE]/50 px-6 sm:px-12 text-center">
        <div className="max-w-4xl mx-auto space-y-6">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sage/10 border border-sage/20 text-xs font-semibold text-sage-dark">
            <Sparkles className="w-3.5 h-3.5 text-sage" />
            <span>Dedicated B.Tech Engineering Portal • CSE Core & CSE AI/ML</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-forest tracking-tight leading-tight">
            Curated Study Notes, Lab Files &amp; Verified PYQs.
          </h1>

          <p className="text-base sm:text-lg text-forest/75 max-w-2xl mx-auto leading-relaxed">
            One single, verified repository for lecture notes, practical files, important questions, and semester exam papers. Built exclusively for Computer Science &amp; Artificial Intelligence engineers.
          </p>

          {/* Quick Search Bar */}
          <div className="max-w-xl mx-auto pt-2">
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                window.open(`/?page=resources&q=${encodeURIComponent(searchQuery)}`, '_blank');
              }}
              className="flex items-center gap-2 p-1.5 rounded-2xl bg-white border border-[#CBD5CE] shadow-sm focus-within:ring-2 focus-within:ring-sage/40 focus-within:border-sage transition-all"
            >
              <div className="pl-3 text-forest/40">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by subject, code (e.g. CS301), or topic..."
                className="flex-1 py-2 text-sm text-forest placeholder:text-forest/40 bg-transparent focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-alabaster font-semibold text-sm shadow-xs transition-colors shrink-0"
              >
                Search
              </button>
            </form>
          </div>

          {/* Quick Action Badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="/?page=resources"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-palesage border border-sage/30 text-xs font-semibold text-forest hover:border-sage transition-all"
            >
              <BookOpen className="w-4 h-4 text-sage" />
              Browse Subject Notes
            </a>
            <a
              href="/?page=resources&category=practical"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-palesage border border-sage/30 text-xs font-semibold text-forest hover:border-sage transition-all"
            >
              <FileCheck className="w-4 h-4 text-sage" />
              Practical Lab Files
            </a>
            <a
              href="/?page=pyqs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-palesage border border-terracotta/30 text-xs font-semibold text-forest hover:border-terracotta transition-all"
            >
              <HelpCircle className="w-4 h-4 text-terracotta" />
              Solved University PYQs
            </a>
          </div>

        </div>
      </section>

      {/* 2. STATS OVERVIEW BAR */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-palesage border border-[#CBD5CE]/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sage/15 text-sage flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-forest">{isLoading ? '...' : stats.totalStudents}</div>
            <div className="text-xs text-forest/65 font-medium">Registered Students</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-palesage border border-[#CBD5CE]/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sage/15 text-sage flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-forest">{isLoading ? '...' : stats.totalResources}</div>
            <div className="text-xs text-forest/65 font-medium">Study Materials</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-palesage border border-[#CBD5CE]/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-terracotta/15 text-terracotta flex items-center justify-center shrink-0">
            <Download className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-forest">{isLoading ? '...' : stats.totalDownloads}</div>
            <div className="text-xs text-forest/65 font-medium">Document Downloads</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-palesage border border-[#CBD5CE]/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sage/15 text-sage flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-forest">{isLoading ? '...' : stats.totalVisits}</div>
            <div className="text-xs text-forest/65 font-medium">Total Portal Visits</div>
          </div>
        </div>
      </section>

      {/* 3. QUICK ACCESS THREE-COLUMN CARDS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-forest">Quick Resource Hub</h2>
          <p className="text-sm text-forest/65">Direct access to the three highest-yield academic categories.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Notes Card */}
          <div className="p-6 rounded-2xl bg-white border border-[#CBD5CE]/60 hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sage text-alabaster flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-forest">Subject Notes</h3>
              <p className="text-xs text-forest/70 leading-relaxed">
                Handwritten and faculty-reviewed chapter notes covering all modules, dry-run algorithmic traces, and proofs.
              </p>
            </div>
            <a
              href="/?page=resources&category=notes"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-sage hover:text-sage-dark group"
            >
              <span>Explore Notes</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          {/* Practical Files Card */}
          <div className="p-6 rounded-2xl bg-white border border-[#CBD5CE]/60 hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sage text-alabaster flex items-center justify-center">
                <FileCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-forest">Practical Files &amp; Labs</h3>
              <p className="text-xs text-forest/70 leading-relaxed">
                Lab manuals, verified code outputs in C, C++, Java, and Python, viva question banks, and complete experiment records.
              </p>
            </div>
            <a
              href="/?page=resources&category=practical"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-sage hover:text-sage-dark group"
            >
              <span>Explore Practicals</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          {/* PYQs Card */}
          <div className="p-6 rounded-2xl bg-white border border-[#CBD5CE]/60 hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-terracotta text-alabaster flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-forest">University PYQs</h3>
              <p className="text-xs text-forest/70 leading-relaxed">
                Year-wise Mid-Semester and End-Semester university exam question papers with full question bank classifications.
              </p>
            </div>
            <a
              href="/?page=pyqs"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:text-terracotta-dark group"
            >
              <span>Browse PYQs</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>
        </div>
      </section>

      {/* 4. LATEST UPLOADED MATERIALS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-forest">Recently Uploaded Documents</h2>
            <p className="text-sm text-forest/65">Latest study notes and files added by faculty and admins.</p>
          </div>
          <a
            href="/?page=resources"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-sage hover:underline hidden sm:block"
          >
            View all resources &rarr;
          </a>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 rounded-2xl bg-palesage/60 border border-[#CBD5CE]/40 animate-pulse p-5" />
            ))}
          </div>
        ) : latestResources.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white border border-[#CBD5CE]/60 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-forest/30 mx-auto" />
            <p className="text-sm font-semibold text-forest">No documents uploaded in this view yet</p>
            <p className="text-xs text-forest/65 max-w-md mx-auto">
              Curriculum notes, lab experiments, and university question papers are organized by academic year.
            </p>
            <a
              href="/?page=resources"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold"
            >
              <span>Explore All Curriculum Resources</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {latestResources.map((res) => (
              <div
                key={res.id}
                className="p-5 rounded-2xl bg-palesage border border-[#CBD5CE]/50 flex flex-col justify-between hover:border-sage/50 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-white border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest">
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

                  <h3 className="font-bold text-forest text-sm line-clamp-2 leading-snug">
                    {res.title}
                  </h3>

                  <p className="text-xs text-forest/70 line-clamp-2 leading-relaxed">
                    {res.description || 'Complete syllabus coverage with essential questions.'}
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
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5CE] text-xs font-medium text-forest hover:bg-palesage flex items-center gap-1 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    onClick={() => handleDownload(res)}
                    className="px-3 py-1.5 rounded-lg bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. POPULAR STUDY RESOURCES */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-forest">Top Downloaded Resources</h2>
          <p className="text-sm text-forest/65">High-scoring notes most favored by engineering students.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {popularResources.map((res, index) => (
            <div
              key={res.id}
              className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-forest/60">
                  <span className="font-mono font-bold text-sage">#{index + 1} Most Downloaded</span>
                  <span>{res.downloads_count} downloads</span>
                </div>
                <h4 className="font-bold text-forest text-sm line-clamp-2 leading-snug">
                  {res.title}
                </h4>
                <p className="text-xs text-forest/70">{res.subject_name}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#CBD5CE]/40 flex items-center justify-between">
                <span className="text-[11px] font-mono text-forest/60">{res.file_size}</span>
                <button
                  onClick={() => handleDownload(res)}
                  className="p-1.5 rounded-lg bg-palesage hover:bg-sage hover:text-alabaster text-forest text-xs transition-colors"
                  title="Download PDF"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
