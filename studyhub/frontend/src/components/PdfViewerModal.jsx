import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X, Download, FileText, ExternalLink, RefreshCw,
  ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Layers, Sparkles, Trophy
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const PDFJS_CDN_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69';
let pdfjsPromise = null;

export async function preloadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import(/* @vite-ignore */ `${PDFJS_CDN_BASE}/build/pdf.min.mjs`).then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN_BASE}/build/pdf.worker.min.mjs`;
      return mod;
    }).catch((err) => {
      pdfjsPromise = null;
      throw err;
    });
  }
  return pdfjsPromise;
}

function parseFileSizeMb(sizeStr) {
  if (!sizeStr || typeof sizeStr !== 'string') return 5;
  const match = sizeStr.match(/([\d.]+)\s*(KB|MB|GB|B)/i);
  if (!match) return 5;
  const val = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  if (unit === 'B') return val / (1024 * 1024);
  if (unit === 'KB') return val / 1024;
  if (unit === 'GB') return val * 1024;
  return val;
}

function getDirectPdfUrl(resource, fallbackUrl) {
  const fp = resource?.file_path || '';
  if (fp.startsWith('blob:')) return fp.slice(5);
  if (fp.startsWith('http://') || fp.startsWith('https://')) return fp;
  return fallbackUrl;
}

export default function PdfViewerModal({ resource, onClose, onOpenSummary, onOpenQuiz }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const isMobileBrowser = typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  // 'pdfjs' = fast byte-range page-by-page viewer (works on both mobile & desktop)
  // 'native' = browser iframe, 'google' = Google Docs embedded viewer
  const [viewerMode, setViewerMode] = useState('pdfjs');
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [isLoadingDoc, setIsLoadingDoc] = useState(true);
  const [isRenderingPage, setIsRenderingPage] = useState(false);
  const [loadedKb, setLoadedKb] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [downloadPercent, setDownloadPercent] = useState(null);

  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const renderTaskRef = useRef(null);
  const loggedPreviewIdRef = useRef(null);

  // Record per-student PDF preview activity once when opened by a logged-in student
  useEffect(() => {
    if (resource?.id && isAuthenticated && loggedPreviewIdRef.current !== resource.id) {
      loggedPreviewIdRef.current = resource.id;
      api.recordStudentActivity(resource.id, 'preview').catch(() => {});
    }
  }, [resource?.id, isAuthenticated]);

  const apiBase = (import.meta.env.VITE_API_BASE_URL || 'https://studyhub-srqh.onrender.com/api').replace(/\/+$/, '');
  const fallbackPreviewUrl = resource ? `${apiBase}/resources/${resource.id}/preview` : '';
  const directPreviewUrl = getDirectPdfUrl(resource, fallbackPreviewUrl);
  const previewUrl = directPreviewUrl || fallbackPreviewUrl;
  const googleViewerUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(previewUrl)}`;
  const isSmallPdf = parseFileSizeMb(resource?.file_size) <= 3.5;

  // Load PDF document directly from Cloud CDN (zero Render 302 hop!).
  // Small PDFs (<= 3.5 MB) stream in 1 single CDN fetch; large PDFs use 512 KB byte-range streaming.
  useEffect(() => {
    if (!resource || viewerMode !== 'pdfjs') return;

    let cancelled = false;
    let loadingTask = null;

    setIsLoadingDoc(true);
    setErrorMsg('');
    setLoadedKb(0);
    setPdfDoc(null);
    setNumPages(0);
    setPageNum(1);
    setZoom(1);

    const openWithUrl = async (targetUrl, useSingleStream) => {
      const pdfjsLib = await preloadPdfJs();
      if (cancelled) return null;

      loadingTask = pdfjsLib.getDocument({
        url: targetUrl,
        rangeChunkSize: useSingleStream ? 1048576 : 524288,
        disableAutoFetch: !useSingleStream,
        disableStream: !useSingleStream,
        cMapUrl: `${PDFJS_CDN_BASE}/cmaps/`,
        cMapPacked: true
      });

      loadingTask.onProgress = ({ loaded }) => {
        if (!cancelled && loaded) {
          setLoadedKb(Math.round(loaded / 1024));
        }
      };

      return loadingTask.promise;
    };

    (async () => {
      try {
        let doc;
        try {
          doc = await openWithUrl(directPreviewUrl, isSmallPdf);
        } catch (primaryErr) {
          if (cancelled || directPreviewUrl === fallbackPreviewUrl) throw primaryErr;
          if (loadingTask) {
            loadingTask.destroy().catch(() => {});
            loadingTask = null;
          }
          doc = await openWithUrl(fallbackPreviewUrl, isSmallPdf);
        }
        if (cancelled || !doc) {
          if (doc) doc.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setIsLoadingDoc(false);
      } catch (err) {
        if (!cancelled) {
          console.warn('PDF.js viewer fallback notice:', err?.message || err);
          setErrorMsg(err?.message || 'Could not load progressive PDF viewer.');
          setIsLoadingDoc(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [resource?.id, viewerMode, directPreviewUrl, fallbackPreviewUrl, isSmallPdf]);

  // Render active page onto HiDPI canvas & warm up next page in background
  const renderPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current || !containerRef.current || viewerMode !== 'pdfjs') return;

    if (renderTaskRef.current) {
      try { renderTaskRef.current.cancel(); } catch (e) {}
      renderTaskRef.current = null;
    }

    setIsRenderingPage(true);
    try {
      const page = await pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const availableWidth = Math.max(280, containerRef.current.clientWidth - 32);
      const fitScale = Math.min(2.2, availableWidth / baseViewport.width);
      const finalScale = fitScale * zoom;
      const viewport = page.getViewport({ scale: finalScale });

      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const task = page.render({
        canvasContext: context,
        viewport
      });
      renderTaskRef.current = task;
      await task.promise;
      renderTaskRef.current = null;

      // Quietly prefetch next page so flipping pages feels instant
      if (pageNum < pdfDoc.numPages) {
        pdfDoc.getPage(pageNum + 1).catch(() => {});
      }
    } catch (err) {
      if (err?.name !== 'RenderingCancelledException') {
        console.warn('Page render notice:', err?.message || err);
      }
    } finally {
      setIsRenderingPage(false);
    }
  }, [pdfDoc, pageNum, zoom, viewerMode]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  // Keyboard navigation (Left / Right arrows & Escape)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (viewerMode === 'pdfjs' && numPages > 0) {
        if (e.key === 'ArrowRight') setPageNum((p) => Math.min(numPages, p + 1));
        if (e.key === 'ArrowLeft') setPageNum((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, viewerMode, numPages]);

  if (!resource) return null;

  const handleDownload = async () => {
    if (!isAuthenticated) {
      openAuthModal('login', 'Please log in to download this protected study material.');
      return;
    }

    setDownloadPercent(0);
    try {
      await api.downloadResourceFile(
        resource.id,
        `${resource.title || 'document'}.pdf`,
        (pct) => setDownloadPercent(pct),
        resource.file_path
      );
    } catch (err) {
      alert('Download error: ' + err.message);
    } finally {
      setDownloadPercent(null);
    }
  };

  const cycleViewerMode = () => {
    setErrorMsg('');
    if (viewerMode === 'pdfjs') {
      setViewerMode(isMobileBrowser ? 'google' : 'native');
    } else {
      setViewerMode('pdfjs');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-forest/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-alabaster rounded-3xl shadow-2xl border border-[#CBD5CE]/70 w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
        
        {/* Modal Top Bar */}
        <div className="bg-palesage px-4 sm:px-5 py-3 border-b border-[#CBD5CE]/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-sage/15 text-sage flex items-center justify-center border border-sage/20 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-forest text-sm sm:text-base leading-tight truncate">
                {resource.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-forest/65 truncate">
                <span className="font-semibold truncate">{resource.subject_name}</span>
                <span>•</span>
                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#CBD5CE] text-[10px]">{resource.subject_code}</span>
                {resource.unit_number && (
                  <>
                    <span>•</span>
                    <span className="font-bold bg-forest text-alabaster px-1.5 py-0.5 rounded text-[10px]">UNIT {resource.unit_number}</span>
                  </>
                )}
                <span>•</span>
                <span>{resource.file_size}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* AI PDF Summary */}
            {onOpenSummary && (
              <button
                onClick={() => onOpenSummary(resource)}
                className="px-2.5 sm:px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-900 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all"
                title="Summarize this PDF with Gemini AI"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">AI Summary</span>
              </button>
            )}

            {/* AI Quiz */}
            {onOpenQuiz && (
              <button
                onClick={() => onOpenQuiz(resource)}
                className="px-2.5 sm:px-3 py-2 rounded-xl bg-terracotta/15 hover:bg-terracotta/25 border border-terracotta/40 text-terracotta-dark text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all"
                title="Take or Generate AI Quiz for this PDF"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quiz</span>
              </button>
            )}

            {/* Switch Viewer Mode */}
            <button
              onClick={cycleViewerMode}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-white border border-[#CBD5CE] text-forest hover:bg-palesage text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all"
              title="Switch PDF Viewer Mode"
            >
              <Layers className="w-3.5 h-3.5 text-sage" />
              <span className="hidden md:inline">
                {viewerMode === 'pdfjs' ? 'Browser Viewer' : 'Fast Page Viewer'}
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
              <span className="hidden sm:inline">Open Tab</span>
            </a>

            {/* Parallel Download PDF */}
            <button
              onClick={handleDownload}
              disabled={downloadPercent !== null}
              className="px-3 sm:px-3.5 py-2 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-75 text-alabaster text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {downloadPercent !== null
                  ? `${downloadPercent}%`
                  : <span className="hidden sm:inline">Download PDF</span>}
              </span>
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

        {/* Page & Zoom Controls Bar (for Fast Page Viewer) */}
        {viewerMode === 'pdfjs' && numPages > 0 && (
          <div className="bg-white px-4 py-2 border-b border-[#CBD5CE]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                disabled={pageNum <= 1}
                className="p-1.5 rounded-lg border border-[#CBD5CE] bg-alabaster hover:bg-palesage disabled:opacity-40 text-forest"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-forest px-1">
                Page {pageNum} of {numPages}
              </span>
              <button
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                disabled={pageNum >= numPages}
                className="p-1.5 rounded-lg border border-[#CBD5CE] bg-alabaster hover:bg-palesage disabled:opacity-40 text-forest"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {isRenderingPage && (
                <span className="text-[11px] text-sage font-medium animate-pulse ml-1">
                  Loading page...
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}
                className="p-1.5 rounded-lg border border-[#CBD5CE] bg-alabaster hover:bg-palesage text-forest"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] text-forest/75 w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.2).toFixed(1)))}
                className="p-1.5 rounded-lg border border-[#CBD5CE] bg-alabaster hover:bg-palesage text-forest"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* PDF Content Area */}
        <div
          ref={containerRef}
          className="flex-1 bg-[#EBF0EC]/60 relative overflow-auto flex flex-col items-center p-3 sm:p-4"
        >
          {viewerMode === 'pdfjs' ? (
            <>
              {isLoadingDoc && (
                <div className="my-auto flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div className="inline-block animate-spin rounded-full h-10 w-10 border-3 border-sage border-t-transparent"></div>
                  <div className="space-y-1 max-w-md">
                    <p className="text-sm font-bold text-forest">
                      Opening Page 1 ({resource.file_size || 'PDF'})...
                    </p>
                    <p className="text-xs text-forest/65">
                      {loadedKb > 0
                        ? `Loaded ${loadedKb} KB (streaming page-by-page instead of waiting for full file)...`
                        : 'Connecting to StudyHub server...'}
                    </p>
                  </div>
                </div>
              )}

              {errorMsg && !isLoadingDoc && (
                <div className="my-auto p-6 rounded-2xl bg-white border border-[#CBD5CE] max-w-md text-center space-y-3 shadow-sm">
                  <p className="text-sm font-bold text-terracotta">Fast Viewer Notice</p>
                  <p className="text-xs text-forest/75">{errorMsg}</p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      onClick={() => setViewerMode(isMobileBrowser ? 'google' : 'native')}
                      className="px-4 py-2 rounded-xl bg-sage text-alabaster text-xs font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Switch to Browser Viewer
                    </button>
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-alabaster border border-[#CBD5CE] text-forest text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Directly
                    </a>
                  </div>
                </div>
              )}

              <canvas
                ref={canvasRef}
                className={`shadow-lg rounded-lg bg-white max-w-full ${isLoadingDoc || errorMsg ? 'hidden' : 'block'}`}
              />
            </>
          ) : (
            <iframe
              key={`${resource.id}-${viewerMode}`}
              src={viewerMode === 'google' ? googleViewerUrl : previewUrl}
              title={resource.title}
              className="w-full h-full border-0 flex-1 rounded-xl bg-white"
            />
          )}
        </div>

        {/* Modal Bottom Bar */}
        <div className="px-4 sm:px-5 py-2.5 bg-palesage/80 border-t border-[#CBD5CE]/50 text-xs text-forest/75 flex flex-wrap items-center justify-between gap-2">
          <span>
            {viewerMode === 'pdfjs'
              ? 'Progressive Page-by-Page Streaming • StudyHub'
              : 'Browser Compatibility Preview • StudyHub'}
          </span>
          <div className="flex items-center gap-3">
            <span>Category: <strong className="capitalize">{resource.category}</strong></span>
            <span>Downloads: <strong>{resource.downloads_count || 0}</strong></span>
          </div>
        </div>

      </div>
    </div>
  );
}
