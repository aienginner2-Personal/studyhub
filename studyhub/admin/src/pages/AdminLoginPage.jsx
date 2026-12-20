import React, { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminApi } from '../services/adminApi';
import TiltCard from '../components/TiltCard';
import { ShieldCheck, AlertCircle, ArrowRight, ExternalLink, Eye, EyeOff, Lock } from 'lucide-react';

export default function AdminLoginPage() {
  const { login } = useAdminAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Please provide administrator credentials.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminApi.login(username.trim(), password);
      if (res.success && res.token) {
        login(res.token, res.admin);
      } else {
        setError(res.message || 'Invalid administrator credentials.');
      }
    } catch (err) {
      setError(err.message || 'Connection to backend failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center p-4 overflow-hidden">
      {/* Subtle 3D Ambient Floating Orbs */}
      <div aria-hidden="true" className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-sage/18 blur-3xl animate-float-orb pointer-events-none" />
      <div aria-hidden="true" className="absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-terracotta/14 blur-3xl animate-float-orb pointer-events-none" />

      <TiltCard maxTilt={3} className="w-full max-w-md glass-3d rounded-[2rem] p-8 sm:p-9 space-y-6 animate-fadeIn">

        {/* Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl icon-cube-forest text-alabaster flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8 text-sage-light" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 border border-[#CBD5CE]/80 text-[10px] font-mono font-bold uppercase tracking-wider text-forest/70 shadow-xs">
            <Lock className="w-3 h-3 text-terracotta" />
            Protected Admin Gateway
          </div>
          <h2 className="text-2xl sm:text-[1.7rem] font-display font-extrabold text-forest tracking-tight">
            StudyHub Administration
          </h2>
          <p className="text-xs text-forest/65 max-w-xs mx-auto leading-relaxed">
            Authorized departmental access for BSACET curriculum, students, AI quizzes, and PDF management.
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="p-3.5 rounded-xl bg-terracotta/10 border border-terracotta/30 flex items-center gap-2 text-xs font-semibold text-terracotta-dark">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form (credentials remain strictly hidden) */}
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-forest uppercase tracking-wider mb-1.5">
              Admin Username or Email
            </label>
            <input
              type="text"
              required
              autoComplete="off"
              placeholder="Enter admin username or email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#CBD5CE] bg-white/90 shadow-inner focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage transition-all"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-forest uppercase tracking-wider mb-1.5">
              Secret Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-[#CBD5CE] bg-white/90 shadow-inner focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-forest/50 hover:text-forest transition-colors"
                tabIndex={-1}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl btn-3d-forest font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In as Administrator'}</span>
            <ArrowRight className="w-4 h-4 text-sage-light" />
          </button>
        </form>

        <div className="pt-2 text-center border-t border-[#CBD5CE]/50">
          <a
            href="https://bsacet-studyhub.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-sage-dark hover:text-sage hover:underline inline-flex items-center gap-1"
          >
            Open Student Portal <ExternalLink className="w-3 h-3" />
          </a>
        </div>

      </TiltCard>
    </div>
  );
}
