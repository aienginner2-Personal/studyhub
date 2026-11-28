import React from 'react';
import { X, Download, FileText, ExternalLink } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PdfViewerModal({ resource, onClose }) {
  const { isAuthenticated, openAuthModal } = useAuth();

  if (!resource) return null;

  const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
  const previewUrl = `${apiBase}/resources/${resource.id}/preview`;

  const handleDownload = async () => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Please log in to download this protected study material.');
      return;
    }

    try {
      await api.downloadResourceFile(resource.id, `${resource.title || 'document'}.pdf`);
    } catch (err) {
      alert('Download error: ' + err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-alabaster rounded-2xl shadow-2xl border border-[#CBD5CE]/60 w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden">
        
        {/* Modal Top Bar */}
        <div className="bg-palesage p-4 border-b border-[#CBD5CE]/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sage/10 text-sage flex items-center justify-center border border-sage/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-forest text-base leading-tight truncate max-w-lg">
                {resource.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-forest/60">
                <span>{resource.subject_name}</span>
                <span>•</span>
                <span className="font-mono">{resource.subject_code}</span>
                <span>•</span>
                <span>{resource.file_size}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="px-3.5 py-2 rounded-lg bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-forest/60 hover:text-forest hover:bg-alabaster transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PDF Frame */}
        <div className="flex-1 bg-white relative">
          <iframe
            src={previewUrl}
            title={resource.title}
            className="w-full h-full border-0"
          />
        </div>

        {/* Modal Bottom Bar */}
        <div className="p-3 bg-palesage/60 border-t border-[#CBD5CE]/40 text-xs text-forest/70 flex items-center justify-between">
          <span>Protected study material preview • StudyHub CSE & AIML</span>
          <div className="flex items-center gap-3">
            <span>Category: <strong className="capitalize">{resource.category}</strong></span>
            <span>Downloads: <strong>{resource.downloads_count}</strong></span>
          </div>
        </div>

      </div>
    </div>
  );
}
