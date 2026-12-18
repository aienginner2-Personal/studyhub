import React, { useState, useEffect } from 'react';
import { X, Download, FileText, ExternalLink, AlertCircle, RefreshCw, Smartphone } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PdfViewerModal({ resource, onClose }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const isMobileBrowser = typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  // Mobile browsers cannot render PDFs inline inside an iframe natively -> use Google Docs viewer on mobile
  const [viewerMode, setViewerMode] = useState(isMobileBrowser ? 'google' : 'native');
  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [slowNotice, setSlowNotice] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!resource) return;
    setIsFrameLoading(true);
    setSlowNotice(false);
    const timer = setTimeout(() => {
      setSlowNotice(true);
    }, 5500);
    return () => clearTimeout(timer);
  }, [resource?.id, viewerMode]);

  if (!resource) return null;

  const apiBase = (import.meta.env.VITE_API_BASE_URL || 'https://studyhub-srqh.onrender.com/api').replace(/\/+$/, '');
  const previewUrl = `${apiBase}/resources/${resource.id}/preview`;
  const googleViewerUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(previewUrl)}`;
  const activeSrc = viewerMode === 'google' ? googleViewerUrl : previewUrl;

  const handleDownload = async () => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Please log in to download this protected study material.');
      return;
    }

    setDownloading(true);
    try {
      await api.downloadResourceFile(resource.id, `${resource.title || 'document'}.pdf`);
    } catch (err) {
      alert('Download error: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const toggleViewerMode = () => {
    setIsFrameLoading(true);
    setSlowNotice(false);
    setViewerMode((prev) => (prev === 'native' ? 'google' : 'native'));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-forest/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-alabaster rounded-3xl shadow-2xl border border-[#CBD5CE]/70 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden">
        
        {/* Modal Top Bar */}
        <div className="bg-palesage px-4 sm:px-5 py-3.5 border-b border-[#CBD5CE]/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sage/15 text-sage flex items-center justify-center border border-sage/20 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-forest text-sm sm:text-base leading-tight truncate">
                {resource.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-forest/65 truncate">
                <span className="font-semibold">{resource.subject_name}</span>
                <span>•</span>
                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#CBD5CE] text-[10px]">{resource.subject_code}</span>
                <span>•</span>
                <span>{resource.file_size}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Switch Viewer Mode (Compatibility vs Standard) */}
            <button
              onClick={toggleViewerMode}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-white border border-[#CBD5CE] text-forest hover:bg-palesage text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all"
              title="Switch between Standard PDF Viewer and Google Compatibility Viewer"
            >
              <Smartphone className="w-3.5 h-3.5 text-sage" />
              <span className="hidden md:inline">
                {viewerMode === 'google' ? 'Standard Viewer' : 'Compatibility Mode'}
              </span>
            </button>

            {/* Open in Fullscreen / New Tab */}
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-white border border-[#CBD5CE] text-forest hover:bg-palesage text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all"
              title="Open PDF directly in a new browser tab"
            >
              <ExternalLink className="w-3.5 h-3.5 text-sage" />
              <span className="hidden sm:inline">Open Fullscreen</span>
            </a>

            {/* Download PDF */}
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="px-3 sm:px-3.5 py-2 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-60 text-alabaster text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{downloading ? 'Downloading...' : 'Download PDF'}</span>
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-forest/60 hover:text-forest hover:bg-white border border-transparent hover:border-[#CBD5CE] transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PDF Frame */}
        <div className="flex-1 bg-white relative flex flex-col">
          {isFrameLoading && (
            <div className="absolute inset-0 z-10 bg-alabaster/95 flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="inline-block animate-spin rounded-full h-10 w-10 border-3 border-sage border-t-transparent"></div>
              <div className="space-y-1 max-w-md">
                <p className="text-sm font-bold text-forest">
                  Loading PDF Document ({resource.file_size || 'PDF'})...
                </p>
                <p className="text-xs text-forest/65">
                  {slowNotice
                    ? 'Large files or server wake-up can take a few extra seconds. You can keep waiting or open directly below:'
                    : 'Fetching verified study material from StudyHub cloud...'}
                </p>
              </div>
              {slowNotice && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-sage text-alabaster text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:bg-sage-dark"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open PDF Directly
                  </a>
                  <button
                    onClick={toggleViewerMode}
                    className="px-4 py-2 rounded-xl bg-white border border-[#CBD5CE] text-forest text-xs font-semibold flex items-center gap-1.5 hover:bg-palesage"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-sage" />
                    {viewerMode === 'google' ? 'Try Standard Viewer' : 'Try Mobile/Google Viewer'}
                  </button>
                </div>
              )}
            </div>
          )}

          <iframe
            key={`${resource.id}-${viewerMode}`}
            src={activeSrc}
            title={resource.title}
            className="w-full h-full border-0 flex-1"
            onLoad={() => setIsFrameLoading(false)}
            onError={() => {
              setIsFrameLoading(false);
              if (viewerMode === 'native') {
                setViewerMode('google');
              }
            }}
          />

          {/* Quick Helper Ribbon */}
          <div className="bg-palesage/40 px-4 py-2 border-t border-[#CBD5CE]/40 flex flex-wrap items-center justify-between gap-2 text-xs text-forest/70">
            <span className="flex flex-wrap items-center gap-2">
              <span>Previewing ({viewerMode === 'google' ? 'Compatibility Mode' : 'Standard'}) •</span>
              <button
                onClick={toggleViewerMode}
                className="text-sage font-semibold hover:underline"
              >
                {viewerMode === 'google' ? 'Switch to Standard' : 'Not loading? Try Compatibility Mode'}
              </button>
              <span>•</span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sage font-semibold hover:underline inline-flex items-center gap-1"
              >
                Open Directly <ExternalLink className="w-3 h-3" />
              </a>
            </span>
            <span className="hidden md:inline font-mono text-[11px] text-forest/50">
              Year {resource.year} • Semester {resource.semester}
            </span>
          </div>
        </div>

        {/* Modal Bottom Bar */}
        <div className="px-5 py-3 bg-palesage/80 border-t border-[#CBD5CE]/50 text-xs text-forest/75 flex items-center justify-between">
          <span>Protected study material preview • StudyHub B.Tech Platform</span>
          <div className="flex items-center gap-3">
            <span>Category: <strong className="capitalize">{resource.category}</strong></span>
            <span>Downloads: <strong>{resource.downloads_count || 0}</strong></span>
          </div>
        </div>

      </div>
    </div>
  );
}
