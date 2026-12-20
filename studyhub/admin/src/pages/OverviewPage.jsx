import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import TiltCard from '../components/TiltCard';
import {
  Users, BookOpen, Download, TrendingUp, MessageSquare,
  ArrowUpRight, CheckCircle2, Eye, Upload, Layers, RefreshCw
} from 'lucide-react';

export default function OverviewPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getDashboardOverview();
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) {
    return (
      <div className="py-24 text-center text-forest/60">
        <div className="inline-block animate-spin rounded-full h-9 w-9 border-3 border-sage border-t-transparent mb-3"></div>
        <p className="text-xs font-semibold">Loading dashboard metrics...</p>
      </div>
    );
  }

  const metrics = data?.metrics || {};

  const kpiCards = [
    {
      label: 'Total Students',
      value: metrics.totalStudents ?? 0,
      sub: `${metrics.activeStudents ?? 0} active`,
      icon: Users,
      cube: 'icon-cube-sage',
      highlight: 'text-sage-dark'
    },
    {
      label: 'Total Logins',
      value: metrics.totalLogins ?? 0,
      sub: 'Student sessions',
      icon: TrendingUp,
      cube: 'icon-cube-forest',
      highlight: 'text-forest/60'
    },
    {
      label: 'Total Materials',
      value: metrics.totalResources ?? 0,
      sub: 'Notes & PYQs',
      icon: BookOpen,
      cube: 'icon-cube-sage',
      highlight: 'text-forest/60'
    },
    {
      label: 'PDF Downloads',
      value: metrics.totalDownloads ?? 0,
      sub: 'Protected requests',
      icon: Download,
      cube: 'icon-cube-terra',
      highlight: 'text-terracotta-dark'
    },
    {
      label: 'Resource Views',
      value: metrics.totalViews ?? 0,
      sub: 'Previews & hits',
      icon: Eye,
      cube: 'icon-cube-forest',
      highlight: 'text-forest/60'
    },
    {
      label: 'Feedback Entries',
      value: metrics.totalFeedback ?? 0,
      sub: 'Student reviews',
      icon: MessageSquare,
      cube: 'icon-cube-terra',
      highlight: 'text-forest/60'
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn pb-12">

      {/* 1. TOP 3D METRICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <TiltCard key={kpi.label} maxTilt={6} className="p-4 rounded-2xl surface-3d space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-forest/60 uppercase tracking-wider leading-tight">
                  {kpi.label}
                </span>
                <div className={`w-8 h-8 rounded-xl ${kpi.cube} text-alabaster flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-display font-extrabold text-forest leading-none">
                  {kpi.value}
                </div>
                <span className={`text-[11px] font-semibold flex items-center gap-1 mt-1.5 ${kpi.highlight}`}>
                  {kpi.label === 'Total Students' && <CheckCircle2 className="w-3 h-3" />}
                  {kpi.sub}
                </span>
              </div>
            </TiltCard>
          );
        })}
      </div>

      {/* 2. QUICK ACTIONS GLASS BANNER */}
      <div className="relative overflow-hidden p-6 rounded-3xl glass-3d flex flex-wrap items-center justify-between gap-4">
        <div aria-hidden="true" className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-sage/12 blur-3xl pointer-events-none" />
        <div className="relative">
          <h3 className="font-display font-bold text-forest text-lg">Administrative Quick Actions</h3>
          <p className="text-xs text-forest/70 mt-0.5">
            Manage PDFs, AI quizzes, curriculum subjects, and student records with single-click shortcuts.
          </p>
        </div>
        <div className="relative flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('resources')}
            className="px-4 py-2.5 rounded-xl btn-3d-sage text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload New Document
          </button>
          <button
            onClick={() => onNavigate('subjects')}
            className="px-4 py-2.5 rounded-xl btn-3d-light text-forest text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-sage" />
            Add New Subject
          </button>
          <button
            onClick={() => onNavigate('feedback')}
            className="px-4 py-2.5 rounded-xl btn-3d-light text-forest text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-terracotta" />
            Sync Google Sheets
          </button>
        </div>
      </div>

      {/* 3. TWO COLUMNS: Recent Students & Recent Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent Student Signups */}
        <div className="surface-3d rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/50">
            <div>
              <h3 className="font-display font-bold text-forest text-base">Recent Student Registrations</h3>
              <p className="text-xs text-forest/60">Newly created student accounts.</p>
            </div>
            <button
              onClick={() => onNavigate('students')}
              className="px-3 py-1.5 rounded-xl btn-3d-light text-xs font-bold text-sage-dark flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-forest/60 font-bold uppercase text-[10px] tracking-wider border-b border-[#CBD5CE]/50">
                  <th className="pb-2.5">Name</th>
                  <th className="pb-2.5">User ID</th>
                  <th className="pb-2.5">Reg No</th>
                  <th className="pb-2.5">Dept</th>
                  <th className="pb-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5CE]/25 text-forest">
                {(data?.recentStudents || []).map((s) => (
                  <tr key={s.id} className="hover:bg-palesage/45 transition-colors">
                    <td className="py-2.5 font-semibold">{s.full_name}</td>
                    <td className="py-2.5 font-mono text-sage-dark font-medium">{s.user_id}</td>
                    <td className="py-2.5 font-mono">{s.registration_number}</td>
                    <td className="py-2.5 uppercase font-mono text-[11px]">{s.department}</td>
                    <td className="py-2.5 text-right">
                      <span className="px-2 py-0.5 rounded-full bg-sage/15 text-sage-dark font-bold text-[10px]">
                        {s.account_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Feedback Submissions */}
        <div className="surface-3d rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/50">
            <div>
              <h3 className="font-display font-bold text-forest text-base">Recent Feedback Submissions</h3>
              <p className="text-xs text-forest/60">Student requests and ratings.</p>
            </div>
            <button
              onClick={() => onNavigate('feedback')}
              className="px-3 py-1.5 rounded-xl btn-3d-light text-xs font-bold text-sage-dark flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {(data?.recentFeedback || []).map((fb) => (
              <div key={fb.id} className="p-3.5 rounded-2xl bg-alabaster border border-[#CBD5CE]/60 text-xs space-y-1.5 hover:border-sage/40 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-forest">{fb.student_name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-amber-500 font-bold">{fb.rating} ★</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      fb.synced_to_sheets ? 'bg-sage/15 text-sage-dark' : 'bg-terracotta/15 text-terracotta-dark'
                    }`}>
                      {fb.synced_to_sheets ? 'Sheets Synced' : 'Pending Sync'}
                    </span>
                  </div>
                </div>
                <div className="text-forest/60 text-[11px] font-mono">{fb.category}</div>
                <p className="text-forest/80 line-clamp-2 leading-relaxed">{fb.message}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
