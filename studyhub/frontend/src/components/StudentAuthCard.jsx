import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { X, Lock, AlertCircle, CheckCircle, ShieldAlert, Eye, EyeOff } from 'lucide-react';

/**
 * Reusable Student Auth Card (Login, Create Account, Forgot Password).
 * Used both inside the full-page StudentLoginPage (?page=login) and AuthModal.
 */
export default function StudentAuthCard({
  activeTab = 'login',
  onTabChange,
  promptMessage = '',
  onClose = null,
  onAuthSuccess = null,
  className = ''
}) {
  const { login } = useAuth();
  const [tab, setTab] = useState(activeTab);

  useEffect(() => {
    setTab(activeTab);
    setErrorMessage('');
    setSuccessMessage('');
  }, [activeTab]);

  // Login Form State
  const [loginUserId, setLoginUserId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Registration Form State
  const [regFullName, setRegFullName] = useState('');
  const [regRegNumber, setRegRegNumber] = useState('');
  const [regUserId, setRegUserId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [regDepartment, setRegDepartment] = useState('CSE Core');
  const [regYear, setRegYear] = useState('1');
  const [regQuestion, setRegQuestion] = useState('What is your high school name?');
  const [regAnswer, setRegAnswer] = useState('');

  // Forgot Password State
  const [forgotUserId, setForgotUserId] = useState('');
  const [forgotAnswer, setForgotAnswer] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');

  // Status & Feedback States
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    if (onTabChange) onTabChange(nextTab);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!loginUserId.trim() || !loginPassword) {
      setErrorMessage('Please provide both User ID and Password.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(loginUserId.trim(), loginPassword);
      if (res.success && res.token) {
        login(res.token, res.student);
        if (onAuthSuccess) onAuthSuccess(res.student);
      } else {
        setErrorMessage(res.message || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Password and Confirm Password do not match.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (!/(?=.*[a-zA-Z])(?=.*[0-9])/.test(regPassword)) {
      setErrorMessage('Password must contain both letters and numbers.');
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(regUserId.trim())) {
      setErrorMessage('User ID must be 3-30 characters (letters, numbers, or underscore only).');
      return;
    }
    if (!regAnswer.trim()) {
      setErrorMessage('Please provide an answer for the password recovery question.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.register({
        full_name: regFullName,
        registration_number: regRegNumber,
        user_id: regUserId.trim(),
        password: regPassword,
        confirm_password: regConfirmPassword,
        department: regDepartment,
        year: parseInt(regYear, 10),
        security_question: regQuestion,
        security_answer: regAnswer.trim()
      });

      if (res.success && res.token) {
        setSuccessMessage('Registration successful! Logging you in...');
        setTimeout(() => {
          login(res.token, res.student);
          if (onAuthSuccess) onAuthSuccess(res.student);
        }, 700);
      } else {
        setErrorMessage(res.message || 'Registration failed.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!forgotUserId.trim() || !forgotAnswer.trim() || !forgotNewPass) {
      setErrorMessage('Please fill in all recovery fields.');
      return;
    }
    if (forgotNewPass !== forgotConfirmPass) {
      setErrorMessage('New passwords do not match.');
      return;
    }
    if (forgotNewPass.length < 6 || !/(?=.*[a-zA-Z])(?=.*[0-9])/.test(forgotNewPass)) {
      setErrorMessage('Password must be at least 6 characters with letters and numbers.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPassword({
        user_id: forgotUserId.trim(),
        security_answer: forgotAnswer.trim(),
        new_password: forgotNewPass,
        confirm_password: forgotConfirmPass
      });

      if (res.success) {
        setSuccessMessage('Password reset successfully! Please log in now with your new password.');
        setTimeout(() => {
          handleTabChange('login');
          setLoginUserId(forgotUserId);
        }, 1200);
      } else {
        setErrorMessage(res.message || 'Password reset failed.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Server error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`bg-alabaster rounded-2xl shadow-xl border border-[#CBD5CE]/60 w-full overflow-hidden transition-all ${className}`}>
      {/* Card Header */}
      <div className="bg-palesage p-5 border-b border-[#CBD5CE]/40 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sage text-alabaster flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-forest text-lg">
              {tab === 'login' && 'Student Login'}
              {tab === 'register' && 'Student Registration'}
              {tab === 'forgot' && 'Reset Password'}
            </h3>
            <p className="text-xs text-forest/60">BSACET StudyHub • B.Tech CSE &amp; AIML</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-forest/50 hover:text-forest hover:bg-alabaster transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Prompt notification banner if triggered by a protected download */}
      {promptMessage && (
        <div className="px-5 py-2.5 bg-terracotta/10 border-b border-terracotta/20 flex items-center gap-2 text-xs font-semibold text-terracotta-dark">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{promptMessage}</span>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex border-b border-[#CBD5CE]/40 bg-palesage/40">
        <button
          type="button"
          onClick={() => handleTabChange('login')}
          className={`flex-1 py-2.5 text-xs font-semibold text-center border-b-2 transition-colors ${
            tab === 'login'
              ? 'border-sage text-sage bg-alabaster'
              : 'border-transparent text-forest/60 hover:text-forest'
          }`}
        >
          Log In
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('register')}
          className={`flex-1 py-2.5 text-xs font-semibold text-center border-b-2 transition-colors ${
            tab === 'register'
              ? 'border-sage text-sage bg-alabaster'
              : 'border-transparent text-forest/60 hover:text-forest'
          }`}
        >
          Create Account
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('forgot')}
          className={`flex-1 py-2.5 text-xs font-semibold text-center border-b-2 transition-colors ${
            tab === 'forgot'
              ? 'border-sage text-sage bg-alabaster'
              : 'border-transparent text-forest/60 hover:text-forest'
          }`}
        >
          Forgot Password
        </button>
      </div>

      {/* Error / Success Banners */}
      {(errorMessage || successMessage) && (
        <div className="p-5 pb-0">
          {errorMessage && (
            <div className="p-3 mb-1 rounded-lg bg-terracotta/10 border border-terracotta/20 flex items-center gap-2 text-xs font-medium text-terracotta-dark">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="p-3 mb-1 rounded-lg bg-sage/10 border border-sage/20 flex items-center gap-2 text-xs font-medium text-sage-dark">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* Form Body */}
      <div className="p-5">
        {tab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-forest mb-1">
                User ID
              </label>
              <input
                type="text"
                required
                placeholder="e.g. rahul_cse or 220103001"
                value={loginUserId}
                onChange={(e) => setLoginUserId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-forest">Password</label>
                <button
                  type="button"
                  onClick={() => handleTabChange('forgot')}
                  className="text-xs text-sage hover:underline"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showLoginPass ? 'text' : 'password'}
                  required
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass(!showLoginPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-forest/50 hover:text-forest"
                  tabIndex={-1}
                >
                  {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-sage hover:bg-sage-dark text-alabaster font-semibold text-sm shadow-sm transition-all duration-150 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>

            <div className="p-3 bg-palesage/60 rounded-lg text-xs text-forest/70 flex items-center justify-between">
              <span>New student at BSACET?</span>
              <button
                type="button"
                onClick={() => handleTabChange('register')}
                className="font-semibold text-sage hover:underline"
              >
                Create free account &rarr;
              </button>
            </div>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-forest mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Roll / Reg No *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 220103001"
                  value={regRegNumber}
                  onChange={(e) => setRegRegNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Choose User ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. rahul22"
                  value={regUserId}
                  onChange={(e) => setRegUserId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Department
                </label>
                <select
                  value={regDepartment}
                  onChange={(e) => setRegDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                >
                  <option value="CSE Core">CSE Core</option>
                  <option value="CSE AI & ML">CSE (AI &amp; ML)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Academic Year
                </label>
                <select
                  value={regYear}
                  onChange={(e) => setRegYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                >
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showRegPass ? 'text' : 'password'}
                    required
                    placeholder="Letters & numbers"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full px-3 py-2 pr-8 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPass(!showRegPass)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-forest/50 hover:text-forest"
                    tabIndex={-1}
                  >
                    {showRegPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Confirm Password *
                </label>
                <input
                  type={showRegPass ? 'text' : 'password'}
                  required
                  placeholder="Repeat password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#CBD5CE]/40">
              <label className="block text-xs font-semibold text-forest mb-1">
                Password Recovery Question *
              </label>
              <select
                value={regQuestion}
                onChange={(e) => setRegQuestion(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#CBD5CE] bg-white mb-2"
              >
                <option value="What is your high school name?">What is your high school name?</option>
                <option value="What is your favorite programming language?">What is your favorite programming language?</option>
                <option value="What city were you born in?">What city were you born in?</option>
              </select>
              <input
                type="text"
                required
                placeholder="Your secret answer (used for password reset)"
                value={regAnswer}
                onChange={(e) => setRegAnswer(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-sage hover:bg-sage-dark text-alabaster font-semibold text-sm shadow-sm transition-all duration-150 disabled:opacity-50 mt-2"
            >
              {loading ? 'Registering Account...' : 'Create Student Account'}
            </button>
          </form>
        )}

        {tab === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-3.5">
            <p className="text-xs text-forest/70">
              Enter your registered User ID and the secret answer you set during registration to safely recover your account.
            </p>

            <div>
              <label className="block text-xs font-semibold text-forest mb-1">
                User ID *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. rahul_cse"
                value={forgotUserId}
                onChange={(e) => setForgotUserId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-forest mb-1">
                Security Recovery Answer *
              </label>
              <input
                type="text"
                required
                placeholder="Answer to your recovery question"
                value={forgotAnswer}
                onChange={(e) => setForgotAnswer(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  New Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 chars"
                  value={forgotNewPass}
                  onChange={(e) => setForgotNewPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Confirm New *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Repeat password"
                  value={forgotConfirmPass}
                  onChange={(e) => setForgotConfirmPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-sage hover:bg-sage-dark text-alabaster font-semibold text-sm shadow-sm transition-all duration-150 disabled:opacity-50 mt-2"
            >
              {loading ? 'Resetting Password...' : 'Reset & Save Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
