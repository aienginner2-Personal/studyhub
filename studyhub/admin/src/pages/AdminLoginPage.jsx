import React, { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminApi } from '../services/adminApi';
import { ShieldCheck, Lock, AlertCircle, ArrowRight, ExternalLink, Eye, EyeOff } from 'lucide-react';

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
    <div className="min-h-screen bg-alabaster flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-[#CBD5CE]/60 p-8 space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-forest text-alabaster flex items-center justify-center mx-auto shadow-sm">
            <ShieldCheck className="w-8 h-8 text-sage" />
          </div>
          <h2 className="text-2xl font-extrabold text-forest tracking-tight">
            StudyHub Administration
          </h2>
          <p className="text-xs text-forest/65 max-w-xs mx-auto">
            Authorized departmental access for curriculum, students, and resources management.
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="p-3.5 rounded-xl bg-terracotta/10 border border-terracotta/20 flex items-center gap-2 text-xs font-semibold text-terracotta-dark">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-forest uppercase tracking-wider mb-1">
              Admin Username or Email
            </label>
            <input
              type="text"
              required
              autoComplete="off"
              placeholder="Enter admin username or email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#CBD5CE] bg-alabaster/40 focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-forest uppercase tracking-wider mb-1">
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
                className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-[#CBD5CE] bg-alabaster/40 focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-forest/50 hover:text-forest transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-forest hover:bg-forest/90 text-alabaster font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In as Administrator'}</span>
            <ArrowRight className="w-4 h-4 text-sage" />
          </button>
        </form>

        <div className="pt-2 text-center">
          <a
            href="https://bsacet-studyhub.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-sage hover:underline inline-flex items-center gap-1"
          >
            Open Student Portal <ExternalLink className="w-3 h-3" />
          </a>
        </div>

      </div>
    </div>
  );
}
