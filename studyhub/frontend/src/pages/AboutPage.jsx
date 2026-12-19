import React from 'react';
import TiltCard from '../components/TiltCard';
import ScrollReveal from '../components/ScrollReveal';
import { BookOpen, Target, Users, Mail, Shield, Sparkles, CheckCircle2, MessageCircle, ExternalLink, GraduationCap } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="space-y-12 animate-fadeIn pb-16">
      
      {/* Header Banner */}
      <div className="relative overflow-hidden glass-3d rounded-[2rem] p-6 sm:p-12 text-center">
        <div aria-hidden="true" className="absolute -top-20 left-10 w-60 h-60 rounded-full bg-sage/12 blur-3xl pointer-events-none" />
        <div aria-hidden="true" className="absolute -bottom-20 right-10 w-60 h-60 rounded-full bg-terracotta/12 blur-3xl pointer-events-none" />
        <div className="relative max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 border border-sage/25 text-xs font-bold text-sage-dark shadow-xs">
            <BookOpen className="w-3.5 h-3.5 text-sage" />
            About StudyHub
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-forest tracking-tight">
            Academic Excellence for{' '}
            <span className="bg-gradient-to-r from-sage-dark to-terracotta bg-clip-text text-transparent">
              B.Tech Engineers
            </span>
          </h1>
          <p className="text-base text-forest/75 leading-relaxed">
            StudyHub was architected to eliminate academic friction, fragmented study groups, and lost Drive links by providing a single, verified curriculum repository for <strong>BSACET, Mathura</strong> students.
          </p>
        </div>
      </div>

      {/* Student Leadership & Creator Card */}
      <TiltCard maxTilt={3} className="p-6 sm:p-8 rounded-3xl surface-3d space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#CBD5CE]/50">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl icon-cube-forest text-alabaster flex items-center justify-center font-display font-extrabold text-xl shrink-0">
              AS
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-display font-bold text-forest">Abhishek Sharma</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-sage/15 text-sage-dark font-bold text-xs tracking-wide border border-sage/25">
                  Technical Head
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-forest/70 mt-0.5">
                B.Tech CSE (AI &amp; ML) • BSA College of Engineering &amp; Technology (BSACET), Mathura
              </p>
            </div>
          </div>

          <a
            href="https://chat.whatsapp.com/F9T0nPO4T1pKmJAjcXxi3R"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl btn-3d-wa font-bold text-xs shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Join BSACET WhatsApp Group</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-90" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-forest/75 leading-relaxed">
          <div className="p-5 rounded-2xl bg-palesage/60 border border-[#CBD5CE]/50 space-y-2">
            <div className="font-bold text-forest text-sm flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-sage" />
              Student-Led Academic Initiative
            </div>
            <p>
              Developed by <strong>Abhishek Sharma</strong> to empower fellow engineering students at <strong>BSACET, Mathura</strong> with instant, organized access to handwritten lecture notes, lab manuals, and solved semester examination papers.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-palesage/60 border border-[#CBD5CE]/50 space-y-2">
            <div className="font-bold text-forest text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-sage" />
              Official WhatsApp Community
            </div>
            <p>
              Join our vibrant student group to receive timely notifications about new notes, ask curriculum doubts, and prepare collaboratively for Mid-Sem and University End-Sem exams.
            </p>
          </div>
        </div>
      </TiltCard>

      {/* Mission & Vision Section */}
      <ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <TiltCard maxTilt={5} className="p-8 rounded-3xl surface-3d space-y-4">
            <div className="w-12 h-12 rounded-2xl icon-cube-sage text-alabaster flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-display font-bold text-forest">Our Core Mission</h2>
            <p className="text-sm text-forest/70 leading-relaxed">
              To provide every B.Tech Computer Science and Artificial Intelligence student at BSACET with instant, organized, and verified access to curriculum study materials, laboratory manuals, assignment guidelines, and university exam papers.
            </p>
          </TiltCard>

          <TiltCard maxTilt={5} className="p-8 rounded-3xl surface-3d space-y-4">
            <div className="w-12 h-12 rounded-2xl icon-cube-terra text-white flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-display font-bold text-forest">Our Academic Vision</h2>
            <p className="text-sm text-forest/70 leading-relaxed">
              To become the premier departmental knowledge base where students and faculty seamlessly contribute notes, share solutions, and elevate semester results with zero distractions and full data security.
            </p>
          </TiltCard>
        </div>
      </ScrollReveal>

      {/* Target Students */}
      <div className="p-8 rounded-3xl bg-palesage border border-[#CBD5CE]/60 space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold text-forest">Designed Specifically For</h2>
          <p className="text-xs text-forest/70">
            Tailored specifically around the four-year engineering curriculum at BSACET.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-[#CBD5CE]/50 space-y-3">
            <h3 className="font-bold text-forest text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sage" />
              B.Tech CSE Core
            </h3>
            <p className="text-xs text-forest/70 leading-relaxed">
              Foundational and systems computing: Data Structures &amp; Algorithms, Discrete Mathematics, Operating Systems, Computer Networks, Database Architectures, Theory of Computation, and Compiler Design.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-[#CBD5CE]/50 space-y-3">
            <h3 className="font-bold text-forest text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sage" />
              B.Tech CSE (AI &amp; ML)
            </h3>
            <p className="text-xs text-forest/70 leading-relaxed">
              Specialized artificial intelligence track: Python for Scientific Computing, Mathematical Optimization, Machine Learning Foundations, Deep Neural Networks, Natural Language Processing, and Computer Vision.
            </p>
          </div>
        </div>
      </div>

      {/* Security & Data Integrity */}
      <div className="p-8 rounded-3xl bg-white border border-[#CBD5CE]/60 space-y-4">
        <div className="w-10 h-10 rounded-xl bg-forest text-alabaster flex items-center justify-center">
          <Shield className="w-5 h-5 text-terracotta" />
        </div>
        <h2 className="text-xl font-bold text-forest">Architecture &amp; Security Principles</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-forest/75 leading-relaxed pt-2">
          <div className="p-4 rounded-xl bg-palesage/50 border border-[#CBD5CE]/40">
            <span className="font-bold block text-forest mb-1">Protected Downloads</span>
            Compulsory student authentication with salted bcrypt hashing ensures document integrity.
          </div>
          <div className="p-4 rounded-xl bg-palesage/50 border border-[#CBD5CE]/40">
            <span className="font-bold block text-forest mb-1">Non-Invasive Tracking</span>
            Visitor counts and downloads are tallied using anonymized one-way hashes without collecting invasive personal tracking data.
          </div>
          <div className="p-4 rounded-xl bg-palesage/50 border border-[#CBD5CE]/40">
            <span className="font-bold block text-forest mb-1">Google Sheets Sync</span>
            Student feedback is securely written to Google Sheets via backend service accounts without exposing private API keys.
          </div>
        </div>
      </div>

      {/* Contact & Support */}
      <div className="p-8 rounded-3xl bg-gradient-to-br from-forest via-[#24382D] to-sage-deeper text-alabaster space-y-4 shadow-3d-float">
        <div className="flex items-center gap-2.5">
          <Mail className="w-5 h-5 text-sage-light" />
          <h2 className="text-xl font-bold">Contact &amp; Administration</h2>
        </div>
        <p className="text-xs text-alabaster/70 max-w-xl leading-relaxed">
          For curriculum updates, faculty verification, or departmental feedback, reach out to the technical team or join our student WhatsApp group.
        </p>
        <div className="pt-2 text-xs font-mono text-alabaster/80 space-y-2">
          <div>Technical Head: <span className="text-sage-light font-bold">Abhishek Sharma (CSE- AI/ML)</span></div>
          <div>College: <span className="text-alabaster font-bold">BSA College of Engineering &amp; Technology (BSACET), Mathura</span></div>
          <div>Email: <a href="mailto:aiengineer2@gmail.com" className="text-sage-light underline">aiengineer2@gmail.com</a></div>
          <div>
            WhatsApp Group:{' '}
            <a 
              href="https://chat.whatsapp.com/F9T0nPO4T1pKmJAjcXxi3R" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-[#25D366] hover:underline inline-flex items-center gap-1 font-semibold"
            >
              Join BSACET StudyHub Community <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div>Campus Portal: StudyHub Academic Portal v2.0 • BSACET</div>
        </div>
      </div>

    </div>
  );
}
