import React, { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  MessageSquare, Star, Send, CheckCircle2, AlertCircle, 
  Table, Sparkles, ShieldCheck, MessageCircle, ExternalLink 
} from 'lucide-react';

export default function FeedbackPage() {
  const { student } = useAuth();
  
  // Form State
  const [studentName, setStudentName] = useState(student ? student.full_name : '');
  const [regNumber, setRegNumber] = useState(student ? student.registration_number : '');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Course Content');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState('');

  // Submission Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successBanner, setSuccessBanner] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const categories = [
    'Course Content',
    'Website UI/UX',
    'Broken Link/PDF',
    'Resource Request',
    'General Feedback'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorBanner('');
    setSuccessBanner(false);

    if (!studentName.trim()) {
      setErrorBanner('Please enter your name.');
      return;
    }
    if (!message.trim() || message.trim().length < 5) {
      setErrorBanner('Please enter a feedback message (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.submitFeedback({
        student_name: studentName.trim(),
        registration_number: regNumber.trim(),
        email: email.trim(),
        category,
        rating,
        message: message.trim()
      });

      if (res.success) {
        setSuccessBanner(true);
        setMessage('');
        // Retain name and reg number if logged in
        if (!student) {
          setStudentName('');
          setRegNumber('');
          setEmail('');
        }
      } else {
        setErrorBanner(res.message || 'Failed to submit feedback.');
      }
    } catch (err) {
      setErrorBanner(err.message || 'Server error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-16">
      
      {/* Header Banner */}
      <div className="bg-palesage/60 rounded-3xl p-6 sm:p-10 border border-[#CBD5CE]/50 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage/15 text-xs font-semibold text-sage-dark">
            <MessageSquare className="w-3.5 h-3.5" />
            Continuous Quality Improvement
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-forest tracking-tight">
            Student Feedback &amp; Note Requests
          </h1>
          <p className="text-sm sm:text-base text-forest/75 leading-relaxed">
            Help us improve StudyHub. Request specific subject notes, report formatting errors, or connect directly with our technical team at <strong>BSACET, Mathura</strong>.
          </p>
        </div>

        <a
          href="https://chat.whatsapp.com/F9T0nPO4T1pKmJAjcXxi3R"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] text-white font-semibold text-xs shadow-sm hover:shadow transition-all shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Join WhatsApp Group</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-90" />
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Feedback Form */}
        <div className="lg:col-span-2">
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#CBD5CE]/60 shadow-xs space-y-6">
            
            <div className="border-b border-[#CBD5CE]/40 pb-4">
              <h2 className="text-xl font-bold text-forest">Submit Your Feedback</h2>
              <p className="text-xs text-forest/65 mt-0.5">
                Every submission is preserved in the database and automatically synced to the administrative Google Sheet.
              </p>
            </div>

            {/* Success Banner */}
            {successBanner && (
              <div className="p-4 rounded-xl bg-sage/10 border border-sage/20 flex items-start gap-3 text-xs text-sage-dark animate-fadeIn">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-sage" />
                <div className="space-y-1">
                  <p className="font-bold text-sm">Thank you! Feedback Received.</p>
                  <p>Your submission has been safely logged in the database and dispatched to the administrator's Google Sheet.</p>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {errorBanner && (
              <div className="p-4 rounded-xl bg-terracotta/10 border border-terracotta/20 flex items-center gap-2 text-xs text-terracotta-dark">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorBanner}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Registration Number <span className="text-forest/40 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 220103001"
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Email Address <span className="text-forest/40 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. rahul@example.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Feedback Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Star Rating */}
              <div>
                <label className="block text-xs font-semibold text-forest mb-1.5">
                  Rate Your StudyHub Experience *
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-forest/20 hover:scale-110 transition-transform focus:outline-none"
                      >
                        <Star
                          className={`w-7 h-7 ${
                            isFilled ? 'text-amber-400 fill-amber-400' : 'text-forest/20'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="text-xs font-bold text-forest/70 ml-2">
                    {rating} of 5 Stars
                  </span>
                </div>
              </div>

              {/* Detailed Message */}
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Your Message or Resource Request *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide specific details: e.g. 'Please upload handwritten notes for Unit 4 of Compiler Design' or 'Page 12 of DSA lab file has a formatting issue'..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 leading-relaxed"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-6 rounded-xl bg-sage hover:bg-sage-dark text-alabaster font-semibold text-sm shadow-sm hover:shadow transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Sending Submission...' : 'Submit Feedback'}
              </button>

            </form>

          </div>
        </div>

        {/* Right Col: WhatsApp, Google Sheets & Security Info */}
        <div className="space-y-6">

          {/* Official WhatsApp Group Card */}
          <div className="p-6 rounded-3xl bg-[#25D366]/10 border border-[#25D366]/30 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shadow-xs shrink-0">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-forest text-base leading-tight">BSACET WhatsApp Group</h3>
                <p className="text-[11px] text-forest/70 font-semibold mt-0.5">Instant Doubt &amp; Note Requests</p>
              </div>
            </div>

            <p className="text-xs text-forest/75 leading-relaxed">
              Need immediate study materials or want to discuss university exam questions? Connect directly with <strong>Abhishek Sharma (CSE- AI/ML, Technical Head)</strong> and fellow engineering students at <strong>BSACET, Mathura</strong>.
            </p>

            <a
              href="https://chat.whatsapp.com/F9T0nPO4T1pKmJAjcXxi3R"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-semibold text-xs shadow-xs hover:shadow transition-all flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Join BSACET WhatsApp Community</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-90" />
            </a>
          </div>
          
          <div className="p-6 rounded-3xl bg-palesage border border-[#CBD5CE]/60 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-sage text-alabaster flex items-center justify-center">
              <Table className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-forest text-base">Google Sheets Integration</h3>
            <p className="text-xs text-forest/70 leading-relaxed">
              When you submit this form, our secure backend directly communicates with Google Sheets API v4 using authenticated Service Account credentials.
            </p>
            <div className="p-3 bg-white/80 rounded-xl border border-[#CBD5CE]/50 text-xs text-forest/80 space-y-1">
              <div className="font-semibold text-forest flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-sage" />
                Secure Architecture
              </div>
              <p>Google API private keys and credentials are never exposed in frontend browser code.</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-[#CBD5CE]/60 space-y-3">
            <h4 className="font-bold text-forest text-sm">Response Time</h4>
            <p className="text-xs text-forest/70 leading-relaxed">
              Note requests and report inquiries are reviewed by department leads and student coordinators within 24 to 48 hours.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
