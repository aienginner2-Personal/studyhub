import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import { 
  MessageSquare, Star, Search, Filter, Download, 
  RefreshCw, CheckCircle2, AlertCircle, Table, ExternalLink
} from 'lucide-react';

export default function FeedbackManagementPage() {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [rating, setRating] = useState('all');

  // Syncing state
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');

  const loadFeedback = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getFeedback({
        search,
        category,
        rating
      });
      if (res.success && res.feedback) {
        setFeedback(res.feedback);
      }
    } catch (err) {
      console.error('Failed to load feedback:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadFeedback, 200);
    return () => clearTimeout(timer);
  }, [search, category, rating]);

  const handleSyncSheets = async () => {
    setIsSyncing(true);
    setSyncStatus('');
    try {
      const res = await adminApi.triggerSheetsSync();
      if (res.success) {
        setSyncStatus(`Sync successful: ${res.result?.synced || 0} entries pushed to Google Sheets.`);
        loadFeedback();
      } else {
        setSyncStatus(`Sync note: ${res.message}`);
      }
    } catch (err) {
      setSyncStatus(`Sync error: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-forest">Student Feedback &amp; Google Sheets</h2>
          <p className="text-xs text-forest/60">
            View submitted reviews, note requests, export CSV datasets, and synchronize with connected Google Sheets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={adminApi.exportFeedbackCsvUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-palesage border border-[#CBD5CE] text-xs font-semibold text-forest flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          <button
            onClick={handleSyncSheets}
            disabled={isSyncing}
            className="px-4 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync to Google Sheets'}
          </button>
        </div>
      </div>

      {syncStatus && (
        <div className="p-3.5 rounded-2xl bg-palesage border border-sage/30 flex items-center gap-2 text-xs text-forest">
          <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
          <span>{syncStatus}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-forest/40" />
          <input
            type="text"
            placeholder="Search student name, reg no, message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Feedback Categories</option>
          <option value="Course Content">Course Content</option>
          <option value="Website UI/UX">Website UI/UX</option>
          <option value="Broken Link/PDF">Broken Link / PDF</option>
          <option value="Resource Request">Resource Request</option>
          <option value="General Feedback">General Feedback</option>
        </select>

        <select
          value={rating}
          onChange={(e) => setRating(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>
      </div>

      {/* Submissions Table */}
      <div className="bg-white rounded-3xl border border-[#CBD5CE]/60 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-forest/60">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
            <p className="text-xs">Loading feedback entries...</p>
          </div>
        ) : feedback.length === 0 ? (
          <div className="py-20 text-center text-forest/60 p-6 space-y-2">
            <MessageSquare className="w-10 h-10 text-forest/30 mx-auto" />
            <p className="font-bold text-sm">No feedback submissions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-palesage/60 border-b border-[#CBD5CE]/40 text-forest/70 uppercase tracking-wider text-[11px] font-bold">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Reg No</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">Feedback Message</th>
                  <th className="py-3 px-4">Submitted Date</th>
                  <th className="py-3 px-4 text-right">Sheets Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5CE]/20 text-forest">
                {feedback.map((f) => (
                  <tr key={f.id} className="hover:bg-palesage/30 transition-colors">
                    <td className="py-3.5 px-4 font-semibold">{f.student_name}</td>
                    <td className="py-3.5 px-4 font-mono">{f.registration_number || 'N/A'}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-palesage text-forest font-mono text-[10px]">
                        {f.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-amber-500">
                      {f.rating} ★
                    </td>
                    <td className="py-3.5 px-4 text-forest/80 max-w-sm">
                      <p className="line-clamp-2 leading-relaxed">{f.message}</p>
                    </td>
                    <td className="py-3.5 px-4 text-forest/60 text-[11px]">
                      {new Date(f.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        f.synced_to_sheets
                          ? 'bg-sage/15 text-sage'
                          : 'bg-terracotta/15 text-terracotta'
                      }`}>
                        {f.synced_to_sheets ? 'Synced' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
