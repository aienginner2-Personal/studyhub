import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Hero3DScene from '../components/Hero3DScene';
import TiltCard from '../components/TiltCard';
import ScrollReveal from '../components/ScrollReveal';
import {
  Search, BookOpen, FileCheck, HelpCircle, Download, Eye,
  Users, TrendingUp, Sparkles, ArrowRight
} from 'lucide-react';

export default function HomePage({ onSelectResource, onNavigate }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [stats, setStats] = useState({ totalStudents: 0, totalResources: 0, totalDownloads: 0, totalPYQs: 0, totalVisits: 0 });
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
      await api.downloadResourceFile(resource.id, `${resource.title}.pdf`, null, resource.file_path);
    } catch (err) {
      alert('Download error: ' + err.message);
    }
  };

  return (
    <div className="space-y-16 sm:space-y-20 animate-fadeIn pb-10">

      {/* 1. SPLIT 3D HERO SECTION */}
      <section className="relative overflow-hidden rounded-[2rem] glass-3d px-6 sm:px-10 lg:px-14 py-10 sm:py-14 lg:py-16">
        {/* Soft Architectural Ambient Blobs */}
        <div aria-hidden="true" className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-sage/12 blur-3xl pointer-events-none" />
        <div aria-hidden="true" className="absolute -bottom-24 right-10 w-72 h-72 rounded-full bg-terracotta/12 blur-3xl pointer-events-none" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">

          {/* Left Column: Copy, Search & Tactile Actions */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/85 border border-sage/25 text-xs font-semibold text-sage-dark shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-terracotta" />
              <span>BSACET, Mathura • CSE Core &amp; AI/ML Portal</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-display font-extrabold text-forest tracking-tight leading-[1.1]">
              Curated Notes, Lab Files &amp;{' '}
              <span className="bg-gradient-to-r from-sage-dark via-sage to-terracotta bg-clip-text text-transparent">
                Verified PYQs
              </span>
              .
            </h1>

            <p className="text-sm sm:text-base text-forest/75 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              One clean, fast repository for unit-wise lecture notes, practical manuals, and solved AKTU exam papers. Built for BSACET engineers with zero distractions.
            </p>

            {/* Elevated 3D Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                window.open(`/?page=resources&q=${encodeURIComponent(searchQuery)}`, '_blank');
              }}
              className="max-w-xl mx-auto lg:mx-0 flex items-center gap-2 p-2 rounded-2xl bg-white border border-[#CBD5CE] shadow-[0_12px_28px_-12px_rgba(28,38,33,0.18),0_3px_0_rgba(203,213,206,0.75)] focus-within:ring-2 focus-within:ring-sage/35 transition-all"
            >
              <div className="pl-2.5 text-sage">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subject, code (e.g. BEE101), or topic..."
                className="flex-1 py-2 text-sm text-forest placeholder:text-forest/40 bg-transparent focus:outline-none min-w-0"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl btn-3d-sage font-bold text-xs sm:text-sm shrink-0"
              >
                Search
              </button>
            </form>

            {/* Tactile 3D Quick Action Pills */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <a
                href="/?page=resources"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-3d-light text-xs font-bold text-forest"
              >
                <BookOpen className="w-4 h-4 text-sage" />
                Browse Subject Notes
              </a>
              <a
                href="/?page=resources&category=practical"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-3d-light text-xs font-bold text-forest"
              >
                <FileCheck className="w-4 h-4 text-sage" />
                Practical Lab Files
              </a>
              <a
                href="/?page=pyqs"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-3d-terra text-xs font-bold"
              >
                <HelpCircle className="w-4 h-4" />
                University PYQs
              </a>
            </div>
          </div>

          {/* Right Column: Interactive 3D Floating Academic Showcase */}
          <div className="lg:col-span-5">
            <Hero3DScene
              totalResources={stats.totalResources || 57}
              totalPYQs={stats.totalPYQs || 17}
            />
          </div>

        </div>
      </section>

      {/* 2. 3D GLASS STATS OVERVIEW BAR */}
      <ScrollReveal>
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {[
            { label: 'Registered Students', value: stats.totalStudents, icon: Users, cube: 'icon-cube-sage' },
            { label: 'Study Materials', value: stats.totalResources, icon: BookOpen, cube: 'icon-cube-forest' },
            { label: 'Document Downloads', value: stats.totalDownloads, icon: Download, cube: 'icon-cube-terra' },
            { label: 'Total Portal Visits', value: stats.totalVisits, icon: TrendingUp, cube: 'icon-cube-sage' }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <TiltCard key={item.label} maxTilt={5} className="rounded-2xl surface-3d p-5 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl ${item.cube} text-alabaster flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-2xl sm:text-3xl font-display font-extrabold text-forest leading-none">
                    {isLoading ? '...' : item.value}
                  </div>
                  <div className="text-xs text-forest/65 font-medium mt-1 truncate">
                    {item.label}
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </section>
      </ScrollReveal>

      {/* 3. QUICK RESOURCE HUB — 3D TILT CARDS */}
      <ScrollReveal>
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-forest tracking-tight">
              Quick Resource Hub
            </h2>
            <p className="text-sm text-forest/65 mt-1">
              Direct access to the three highest-yield academic categories.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <TiltCard maxTilt={6} className="p-6 sm:p-7 rounded-3xl surface-3d flex flex-col justify-between">
              <div className="space-y-3.5">
                <div className="w-12 h-12 rounded-2xl icon-cube-sage text-alabaster flex items-center justify-center">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-display font-bold text-forest">Subject Notes</h3>
                <p className="text-xs sm:text-sm text-forest/70 leading-relaxed">
                  Handwritten and faculty-reviewed chapter notes covering Units 1–5, dry-run traces, and formulas.
                </p>
              </div>
              <a
                href="/?page=resources&category=notes"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-sage-dark hover:text-sage group"
              >
                <span>Explore Notes</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </TiltCard>

            <TiltCard maxTilt={6} className="p-6 sm:p-7 rounded-3xl surface-3d flex flex-col justify-between">
              <div className="space-y-3.5">
                <div className="w-12 h-12 rounded-2xl icon-cube-forest text-alabaster flex items-center justify-center">
                  <FileCheck className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-display font-bold text-forest">Practical Files &amp; Labs</h3>
                <p className="text-xs sm:text-sm text-forest/70 leading-relaxed">
                  Lab manuals, verified code outputs in C, Java, and Python, viva banks, and experiment records.
                </p>
              </div>
              <a
                href="/?page=resources&category=practical"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:text-sage-dark group"
              >
                <span>Explore Practicals</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </TiltCard>

            <TiltCard maxTilt={6} className="p-6 sm:p-7 rounded-3xl surface-3d flex flex-col justify-between">
              <div className="space-y-3.5">
                <div className="w-12 h-12 rounded-2xl icon-cube-terra text-white flex items-center justify-center">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-display font-bold text-forest">University PYQs</h3>
                <p className="text-xs sm:text-sm text-forest/70 leading-relaxed">
                  Year-wise Mid-Semester and End-Semester AKTU exam question papers organized by semester.
                </p>
              </div>
              <a
                href="/?page=pyqs"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-terracotta-dark hover:text-terracotta group"
              >
                <span>Browse PYQs</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </TiltCard>
          </div>
        </section>
      </ScrollReveal>

      {/* 4. RECENTLY UPLOADED 3D CARDS */}
      <ScrollReveal>
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-forest tracking-tight">
                Recently Uploaded Documents
              </h2>
              <p className="text-sm text-forest/65 mt-1">
                Latest study notes and files added to the BSACET repository.
              </p>
            </div>
            <a
              href="/?page=resources"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl btn-3d-light text-xs font-bold text-sage-dark hidden sm:inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-48 rounded-3xl bg-palesage/70 border border-[#CBD5CE]/60 animate-pulse p-5" />
              ))}
            </div>
          ) : latestResources.length === 0 ? (
            <div className="p-10 rounded-3xl surface-3d text-center space-y-3">
              <BookOpen className="w-8 h-8 text-forest/30 mx-auto" />
              <p className="text-sm font-bold text-forest">No documents uploaded in this view yet</p>
              <a
                href="/?page=resources"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-3d-sage text-xs font-bold"
              >
                <span>Explore All Curriculum Resources</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {latestResources.map((res) => (
                <TiltCard
                  key={res.id}
                  maxTilt={4}
                  className="p-5 rounded-3xl surface-3d flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-palesage border border-[#CBD5CE] text-[10px] font-mono font-bold text-forest">
                        {res.subject_code}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {res.unit_number && (
                          <span className="px-2 py-0.5 rounded-full bg-forest text-alabaster font-mono font-bold text-[10px]">
                            UNIT {res.unit_number}
                          </span>
                        )}
                        {res.badge && (
                          <span className="px-2 py-0.5 rounded-full bg-terracotta/15 text-terracotta-dark font-semibold text-[10px]">
                            {res.badge}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-sage/15 text-sage-dark font-bold text-[10px] uppercase">
                          {res.category}
                        </span>
                      </div>
                    </div>

                    <h3 className="font-display font-bold text-forest text-sm sm:text-base line-clamp-2 leading-snug">
                      {res.title}
                    </h3>

                    <p className="text-xs text-forest/70 line-clamp-2 leading-relaxed">
                      {res.description || 'Complete syllabus coverage with essential questions.'}
                    </p>

                    <div className="flex items-center gap-2 text-[11px] text-forest/60 pt-0.5 font-mono">
                      <span>Year {res.year}</span>
                      <span>•</span>
                      <span>Sem {res.semester}</span>
                      <span>•</span>
                      <span>{res.file_size}</span>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#CBD5CE]/50 flex items-center justify-between gap-2.5">
                    <button
                      onClick={() => onSelectResource(res)}
                      className="flex-1 py-2 px-3 rounded-xl btn-3d-light text-xs font-bold text-forest flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-sage" />
                      Preview
                    </button>
                    <button
                      onClick={() => handleDownload(res)}
                      className="flex-1 py-2 px-3 rounded-xl btn-3d-sage text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </TiltCard>
              ))}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* 5. TOP DOWNLOADED 3D SHELF */}
      <ScrollReveal>
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-forest tracking-tight">
              Top Downloaded Resources
            </h2>
            <p className="text-sm text-forest/65 mt-1">
              High-scoring notes most favored by engineering students.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularResources.map((res, index) => (
              <TiltCard
                key={res.id}
                maxTilt={5}
                className="p-5 rounded-3xl surface-3d flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="px-2 py-0.5 rounded-lg bg-sage/15 text-sage-dark font-mono font-bold">
                      #{index + 1} Popular
                    </span>
                    <span className="text-forest/60 font-mono">{res.downloads_count} dl</span>
                  </div>
                  <h4 className="font-display font-bold text-forest text-sm line-clamp-2 leading-snug">
                    {res.title}
                  </h4>
                  <p className="text-xs text-forest/65 truncate">{res.subject_name}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#CBD5CE]/50 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-forest/60">{res.file_size}</span>
                  <button
                    onClick={() => handleDownload(res)}
                    className="p-2 rounded-xl btn-3d-sage text-alabaster"
                    title="Download PDF"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </TiltCard>
            ))}
          </div>
        </section>
      </ScrollReveal>

    </div>
  );
}
