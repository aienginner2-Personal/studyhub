import React from 'react';
import { BookOpen, ExternalLink, Shield, MessageCircle } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="relative mt-24 bg-gradient-to-b from-palesage/90 to-[#DFE8E1] border-t border-[#CBD5CE]/80 text-forest pt-14 pb-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">

          {/* Brand Info */}
          <div className="md:col-span-1 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl icon-cube-sage flex items-center justify-center text-alabaster">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl font-display font-extrabold tracking-tight text-forest leading-none block">
                  StudyHub
                </span>
                <span className="text-[10px] font-mono text-forest/55 uppercase tracking-wider">
                  BSACET, Mathura
                </span>
              </div>
            </div>
            <p className="text-sm text-forest/75 leading-relaxed">
              The premier academic repository and study portal designed specifically for B.Tech Computer Science Core and AI &amp; ML students at <strong>BSACET, Mathura</strong>.
            </p>
            <div className="inline-flex items-center px-3 py-1.5 rounded-xl bg-white/70 border border-[#CBD5CE]/70 text-[11px] text-forest/70 font-mono shadow-xs">
              Technical Lead: Abhishek Sharma
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-display font-bold text-forest uppercase tracking-wider mb-3.5">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-sm text-forest/75">
              <li>
                <a href="/?page=home" target="_blank" rel="noopener noreferrer" className="hover:text-sage-dark font-medium transition-colors inline-flex items-center gap-1">
                  Home Portal <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=resources" target="_blank" rel="noopener noreferrer" className="hover:text-sage-dark font-medium transition-colors inline-flex items-center gap-1">
                  Academic Resources <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=pyqs" target="_blank" rel="noopener noreferrer" className="hover:text-sage-dark font-medium transition-colors inline-flex items-center gap-1">
                  University PYQs <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=feedback" target="_blank" rel="noopener noreferrer" className="hover:text-sage-dark font-medium transition-colors inline-flex items-center gap-1">
                  Student Feedback <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=about" target="_blank" rel="noopener noreferrer" className="hover:text-sage-dark font-medium transition-colors inline-flex items-center gap-1">
                  About Platform <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a
                  href="https://chat.whatsapp.com/F9T0nPO4T1pKmJAjcXxi3R"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#199D4A] font-bold hover:underline inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Group <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              </li>
            </ul>
          </div>

          {/* Academic Specializations */}
          <div>
            <h4 className="text-xs font-display font-bold text-forest uppercase tracking-wider mb-3.5">
              Academic Streams
            </h4>
            <ul className="space-y-2.5 text-sm text-forest/75">
              <li className="p-2.5 rounded-xl bg-white/60 border border-[#CBD5CE]/60">
                <span className="font-bold text-forest text-xs block">B.Tech CSE Core</span>
                <span className="block text-[11px] text-forest/65">Systems, Algorithms, DBMS, Networks</span>
              </li>
              <li className="p-2.5 rounded-xl bg-white/60 border border-[#CBD5CE]/60">
                <span className="font-bold text-forest text-xs block">B.Tech CSE (AI &amp; ML)</span>
                <span className="block text-[11px] text-forest/65">Neural Networks, Deep Learning, NLP</span>
              </li>
            </ul>
          </div>

          {/* Administration & Security */}
          <div>
            <h4 className="text-xs font-display font-bold text-forest uppercase tracking-wider mb-3.5">
              Administration &amp; Portal
            </h4>
            <p className="text-xs text-forest/75 leading-relaxed mb-4">
              Authorized administrators can manage notes, syllabus files, and review user feedback.
            </p>
            <a
              href="https://studyhub-ld6t.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-forest text-alabaster shadow-[0_4px_0_#0F1512,0_10px_18px_-6px_rgba(28,38,33,0.4)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all"
            >
              <Shield className="w-3.5 h-3.5 text-terracotta-light" />
              Admin Portal
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

        </div>

        {/* Bottom Banner */}
        <div className="pt-7 border-t border-[#CBD5CE]/70 flex flex-col sm:flex-row items-center justify-between text-xs text-forest/65 gap-3">
          <div>
            &copy; {new Date().getFullYear()} StudyHub • Maintained by{' '}
            <strong className="text-forest">Abhishek Sharma (CSE- AI/ML, Technical Head)</strong> • BSACET, Mathura.
          </div>
          <div className="flex items-center gap-1 font-mono text-[11px]">
            Protected with bcrypt hashing &amp; server-side validation.
          </div>
        </div>
      </div>
    </footer>
  );
}
