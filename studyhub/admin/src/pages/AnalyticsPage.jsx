import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { BarChart3, TrendingUp, Download, Eye, Users, RefreshCw } from 'lucide-react';

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAnalytics();
      if (res.success && res.analytics) {
        setAnalytics(res.analytics);
      }
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="py-24 text-center text-forest/60">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
        <p className="text-xs">Generating analytical charts...</p>
      </div>
    );
  }

  const dailyTrend = analytics?.dailyTrend || [];
  const topDownloads = analytics?.topDownloads || [];
  const subjectDistribution = analytics?.subjectDistribution || [];

  return (
    <div className="space-y-8 animate-fadeIn pb-16">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-forest">Website Usage Analytics &amp; Trends</h2>
          <p className="text-xs text-forest/60">
            Non-invasive tracking of daily visitors, logins, downloads, and most accessed academic materials.
          </p>
        </div>
        <button
          onClick={loadAnalytics}
          className="p-2 rounded-xl bg-white border border-[#CBD5CE] text-xs font-semibold text-forest hover:bg-palesage flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Charts
        </button>
      </div>

      {/* CHART 1: DAILY VISITOR & VIEW ACTIVITY */}
      <div className="p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-2xs space-y-4">
        <div>
          <h3 className="font-bold text-forest text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sage" />
            Daily Visitors &amp; Page Views Over Time
          </h3>
          <p className="text-xs text-forest/60">Daily unique visitor count vs. total page views.</p>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyTrend}>
              <defs>
                <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4A7C59" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#4A7C59" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D96B52" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#D96B52" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EBF0EC" />
              <XAxis dataKey="stat_date" tick={{ fontSize: 10, fill: '#1C2621' }} />
              <YAxis tick={{ fontSize: 10, fill: '#1C2621' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#F8F9F7', 
                  borderRadius: '12px', 
                  border: '1px solid #CBD5CE', 
                  fontSize: '12px' 
                }} 
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Area type="monotone" dataKey="total_views" name="Page Views" stroke="#4A7C59" strokeWidth={2} fillOpacity={1} fill="url(#colorViews)" />
              <Area type="monotone" dataKey="unique_visitors" name="Unique Visitors" stroke="#D96B52" strokeWidth={2} fillOpacity={1} fill="url(#colorVisitors)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* CHART 2: DAILY LOGINS & DOWNLOADS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        <div className="p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-2xs space-y-4">
          <div>
            <h3 className="font-bold text-forest text-base flex items-center gap-2">
              <Download className="w-4 h-4 text-terracotta" />
              Student Logins &amp; Document Downloads
            </h3>
            <p className="text-xs text-forest/60">Daily engagement trends.</p>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EBF0EC" />
                <XAxis dataKey="stat_date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#F8F9F7', borderRadius: '12px', border: '1px solid #CBD5CE', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="total_downloads" name="Downloads" stroke="#D96B52" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="total_logins" name="Logins" stroke="#1C2621" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 3: RESOURCES BY SUBJECT */}
        <div className="p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-2xs space-y-4">
          <div>
            <h3 className="font-bold text-forest text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sage" />
              Documents Count by Subject
            </h3>
            <p className="text-xs text-forest/60">Distribution of available study materials.</p>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#EBF0EC" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="subject_name" width={110} tick={{ fontSize: 9 }} />
                <Tooltip contentStyle={{ backgroundColor: '#F8F9F7', borderRadius: '12px', border: '1px solid #CBD5CE', fontSize: '12px' }} />
                <Bar dataKey="count" name="Materials" fill="#4A7C59" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* TOP 10 MOST DOWNLOADED PDFS */}
      <div className="p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-2xs space-y-4">
        <div>
          <h3 className="font-bold text-forest text-base">Top 10 Most Downloaded Educational PDFs</h3>
          <p className="text-xs text-forest/60">Ranked by total student downloads.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-palesage/60 border-b border-[#CBD5CE]/40 text-forest/70 uppercase text-[11px] font-bold">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Year</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Downloads</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5CE]/20 text-forest">
              {topDownloads.map((item, index) => (
                <tr key={item.id} className="hover:bg-palesage/30">
                  <td className="py-3 px-4 font-mono font-bold text-sage">#{index + 1}</td>
                  <td className="py-3 px-4 font-semibold">{item.title}</td>
                  <td className="py-3 px-4">{item.subject_name}</td>
                  <td className="py-3 px-4 font-mono">Year {item.year}</td>
                  <td className="py-3 px-4 uppercase font-mono text-[10px]">{item.category}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-terracotta">
                    {item.downloads_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
