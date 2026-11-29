import React from 'react';
import { BookOpen, Heart, Mail, ExternalLink, Shield, MessageCircle } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-palesage border-t border-[#CBD5CE]/60 text-forest pt-12 pb-8 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-sage flex items-center justify-center text-alabaster">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-forest">
                StudyHub
              </span>
            </div>
            <p className="text-sm text-forest/70 leading-relaxed">
              The premier academic repository and study portal designed specifically for B.Tech Computer Science Core and AI &amp; ML students at <strong>BSACET, Mathura</strong>.
            </p>
            <div className="text-xs text-forest/60 font-mono">
              BSACET, Mathura • Technical Lead: Abhishek Sharma
            </div>
          </div>

          {/* Quick Links (Open in new tabs) */}
          <div>
            <h4 className="text-xs font-bold text-forest uppercase tracking-wider mb-3">
              Navigation
            </h4>
            <ul className="space-y-2 text-sm text-forest/75">
              <li>
                <a href="/?page=home" target="_blank" rel="noopener noreferrer" className="hover:text-sage transition-colors inline-flex items-center gap-1">
                  Home Portal <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=resources" target="_blank" rel="noopener noreferrer" className="hover:text-sage transition-colors inline-flex items-center gap-1">
                  Academic Resources <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=pyqs" target="_blank" rel="noopener noreferrer" className="hover:text-sage transition-colors inline-flex items-center gap-1">
                  University PYQs <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=feedback" target="_blank" rel="noopener noreferrer" className="hover:text-sage transition-colors inline-flex items-center gap-1">
                  Student Feedback <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a href="/?page=about" target="_blank" rel="noopener noreferrer" className="hover:text-sage transition-colors inline-flex items-center gap-1">
                  About Platform <ExternalLink className="w-3 h-3 opacity-50" />
                </a>
              </li>
              <li>
                <a 
                  href="https://chat.whatsapp.com/F9T0nPO4T1pKmJAjcXxi3R" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-[#25D366] font-semibold hover:underline inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Group <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              </li>
            </ul>
          </div>

          {/* Academic Specializations */}
          <div>
            <h4 className="text-xs font-bold text-forest uppercase tracking-wider mb-3">
              Academic Streams
            </h4>
            <ul className="space-y-2 text-sm text-forest/75">
              <li>
                <span className="font-medium text-forest">B.Tech CSE Core</span>
                <span className="block text-xs text-forest/60">Systems, Algorithms, Databases, Networks</span>
              </li>
              <li>
                <span className="font-medium text-forest">B.Tech CSE (AI & ML)</span>
                <span className="block text-xs text-forest/60">Neural Networks, Deep Learning, NLP, CV</span>
              </li>
              <li>
                <span className="font-medium text-forest">1st to 4th Year Curriculum</span>
                <span className="block text-xs text-forest/60">Semesters 1 through 8</span>
              </li>
            </ul>
          </div>

          {/* Administration & Security */}
          <div>
            <h4 className="text-xs font-bold text-forest uppercase tracking-wider mb-3">
              Administration & Portal
            </h4>
            <p className="text-sm text-forest/70 mb-4">
              Authorized administrators can manage notes, syllabus files, and review user feedback.
            </p>
            <a
              href="https://studyhub-ld6t.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg bg-forest text-alabaster hover:bg-forest/90 transition-colors shadow-xs"
            >
              <Shield className="w-3.5 h-3.5 text-terracotta" />
              Admin Portal
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

        </div>

        {/* Bottom Banner */}
        <div className="pt-8 border-t border-[#CBD5CE]/40 flex flex-col sm:flex-row items-center justify-between text-xs text-forest/60 gap-4">
          <div>
            &copy; {new Date().getFullYear()} StudyHub • Maintained by <strong className="text-forest">Abhishek Sharma (CSE- AI/ML, Technical Head)</strong> • BSACET, Mathura.
          </div>
          <div className="flex items-center gap-1 font-mono text-[11px]">
            Protected with bcrypt hashing &amp; server-side validation.
          </div>
        </div>
      </div>
    </footer>
  );
}
