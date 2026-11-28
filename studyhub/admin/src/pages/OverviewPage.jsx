import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import { 
  Users, BookOpen, Download, TrendingUp, MessageSquare, 
  ShieldCheck, AlertCircle, RefreshCw, ArrowUpRight, CheckCircle2 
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
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
        <p className="text-xs">Loading dashboard metrics...</p>
      </div>
    );
  }

  const metrics = data?.metrics || {};

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      
      {/* 1. TOP METRICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        
        <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-1 shadow-2xs">
          <span className="text-[10px] font-bold text-forest/60 uppercase tracking-wider block">
            Total Students
          </span>
          <div className="text-2xl font-extrabold text-forest">{metrics.totalStudents}</div>
          <span className="text-[11px] text-sage font-semibold flex items-center gap-0.5">
            <CheckCircle2 className="w-3 h-3" />
            {metrics.activeStudents} active
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-1 shadow-2xs">
          <span className="text-[10px] font-bold text-forest/60 uppercase tracking-wider block">
            Total Logins
          </span>
          <div className="text-2xl font-extrabold text-forest">{metrics.totalLogins}</div>
          <span className="text-[11px] text-forest/50">Student sessions</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-1 shadow-2xs">
          <span className="text-[10px] font-bold text-forest/60 uppercase tracking-wider block">
            Total Materials
          </span>
          <div className="text-2xl font-extrabold text-forest">{metrics.totalResources}</div>
          <span className="text-[11px] text-forest/50">Notes &amp; PYQs</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-1 shadow-2xs">
          <span className="text-[10px] font-bold text-forest/60 uppercase tracking-wider block">
            PDF Downloads
          </span>
          <div className="text-2xl font-extrabold text-terracotta">{metrics.totalDownloads}</div>
          <span className="text-[11px] text-forest/50">Protected requests</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-1 shadow-2xs">
          <span className="text-[10px] font-bold text-forest/60 uppercase tracking-wider block">
            Resource Views
          </span>
          <div className="text-2xl font-extrabold text-forest">{metrics.totalViews}</div>
          <span className="text-[11px] text-forest/50">Previews &amp; hits</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 space-y-1 shadow-2xs">
          <span className="text-[10px] font-bold text-forest/60 uppercase tracking-wider block">
            Feedback Entries
          </span>
          <div className="text-2xl font-extrabold text-forest">{metrics.totalFeedback}</div>
          <span className="text-[11px] text-forest/50">Student reviews</span>
        </div>

      </div>

      {/* 2. QUICK ACTIONS BANNER */}
      <div className="p-6 rounded-3xl bg-palesage border border-[#CBD5CE]/60 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-forest text-base">Administrative Quick Actions</h3>
          <p className="text-xs text-forest/70">Manage files, curriculum subjects, and student records with single-click shortcuts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('resources')}
            className="px-4 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold shadow-xs transition-colors"
          >
            + Upload New Document
          </button>
          <button
            onClick={() => onNavigate('subjects')}
            className="px-4 py-2 rounded-xl bg-white hover:bg-alabaster border border-[#CBD5CE] text-forest text-xs font-semibold transition-colors"
          >
            + Add New Subject
          </button>
          <button
            onClick={() => onNavigate('feedback')}
            className="px-4 py-2 rounded-xl bg-white hover:bg-alabaster border border-[#CBD5CE] text-forest text-xs font-semibold transition-colors"
          >
            Sync Google Sheets
          </button>
        </div>
      </div>

      {/* 3. TWO COLUMNS: Recent Students & Recent Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Student Signups */}
        <div className="bg-white rounded-3xl border border-[#CBD5CE]/60 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/40">
            <div>
              <h3 className="font-bold text-forest text-base">Recent Student Registrations</h3>
              <p className="text-xs text-forest/60">Newly created student accounts.</p>
            </div>
            <button
              onClick={() => onNavigate('students')}
              className="text-xs font-semibold text-sage hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-forest/60 font-semibold border-b border-[#CBD5CE]/40">
                  <th className="pb-2">Name</th>
                  <th className="pb-2">User ID</th>
                  <th className="pb-2">Reg No</th>
                  <th className="pb-2">Dept</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5CE]/20 text-forest">
                {(data?.recentStudents || []).map((s) => (
                  <tr key={s.id} className="hover:bg-palesage/40">
                    <td className="py-2.5 font-medium">{s.full_name}</td>
                    <td className="py-2.5 font-mono text-forest/70">{s.user_id}</td>
                    <td className="py-2.5 font-mono">{s.registration_number}</td>
                    <td className="py-2.5 uppercase font-mono text-[11px]">{s.department}</td>
                    <td className="py-2.5 text-right">
                      <span className="px-2 py-0.5 rounded-full bg-sage/15 text-sage font-semibold text-[10px]">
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
        <div className="bg-white rounded-3xl border border-[#CBD5CE]/60 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/40">
            <div>
              <h3 className="font-bold text-forest text-base">Recent Feedback Submissions</h3>
              <p className="text-xs text-forest/60">Student requests and ratings.</p>
            </div>
            <button
              onClick={() => onNavigate('feedback')}
              className="text-xs font-semibold text-sage hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {(data?.recentFeedback || []).map((fb) => (
              <div key={fb.id} className="p-3 rounded-xl bg-palesage/50 border border-[#CBD5CE]/40 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-forest">{fb.student_name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-amber-500 font-bold">{fb.rating} ★</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      fb.synced_to_sheets ? 'bg-sage/15 text-sage' : 'bg-terracotta/15 text-terracotta'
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
