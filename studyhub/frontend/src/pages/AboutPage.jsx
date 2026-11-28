import React from 'react';
import { BookOpen, Target, Users, Mail, Shield, Sparkles, CheckCircle2 } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="space-y-12 animate-fadeIn pb-16">
      
      {/* Header Banner */}
      <div className="bg-palesage/60 rounded-3xl p-6 sm:p-12 border border-[#CBD5CE]/50 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sage/15 text-xs font-semibold text-sage-dark">
            <BookOpen className="w-3.5 h-3.5" />
            About StudyHub
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-forest tracking-tight">
            Academic Excellence for B.Tech Engineers
          </h1>
          <p className="text-base text-forest/75 leading-relaxed">
            StudyHub was architected to eliminate academic friction, fragmented WhatsApp groups, and lost Google Drive links by providing a single, verified repository.
          </p>
        </div>
      </div>

      {/* Mission & Vision Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-8 rounded-3xl bg-white border border-[#CBD5CE]/60 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-sage/15 text-sage flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-forest">Our Core Mission</h2>
          <p className="text-sm text-forest/70 leading-relaxed">
            To provide every B.Tech Computer Science and Artificial Intelligence student with instant, organized, and verified access to curriculum study materials, laboratory manuals, assignment guidelines, and university exam papers.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-white border border-[#CBD5CE]/60 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-forest">Our Academic Vision</h2>
          <p className="text-sm text-forest/70 leading-relaxed">
            To become the premier departmental knowledge base where students and faculty seamlessly contribute notes, share solutions, and elevate semester results with zero distractions and full data security.
          </p>
        </div>
      </div>

      {/* Target Students */}
      <div className="p-8 rounded-3xl bg-palesage border border-[#CBD5CE]/60 space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold text-forest">Designed Specifically For</h2>
          <p className="text-xs text-forest/70">
            Tailored specifically around the four-year engineering curriculum.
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
      <div className="p-8 rounded-3xl bg-forest text-alabaster space-y-4">
        <div className="flex items-center gap-2.5">
          <Mail className="w-5 h-5 text-sage-light" />
          <h2 className="text-xl font-bold">Contact &amp; Administration</h2>
        </div>
        <p className="text-xs text-alabaster/70 max-w-xl leading-relaxed">
          For curriculum updates, faculty verification, or departmental permissions, reach out to the StudyHub administrative council.
        </p>
        <div className="pt-2 text-xs font-mono text-alabaster/80 space-y-1">
          <div>Email: <a href="mailto:admin@studyhub.edu" className="text-sage-light underline">admin@studyhub.edu</a></div>
          <div>Department: Computer Science &amp; Engineering</div>
          <div>Campus Portal: StudyHub Academic Portal v2.0</div>
        </div>
      </div>

    </div>
  );
}
