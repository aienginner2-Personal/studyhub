import React, { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminApi } from '../services/adminApi';
import { Shield, KeyRound, User, RefreshCw, X, CheckCircle, AlertCircle, Menu } from 'lucide-react';

export default function AdminHeader({ title, subtitle, onRefresh, onOpenMenu }) {
  const { admin, updateAdminData } = useAdminAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'password'

  // Profile Form State
  const [fullName, setFullName] = useState(admin ? admin.full_name || '' : '');
  const [username, setUsername] = useState(admin ? admin.username || '' : '');
  const [email, setEmail] = useState(admin ? admin.email || '' : '');

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const openModal = (tab = 'profile') => {
    setActiveTab(tab);
    setFullName(admin ? admin.full_name || '' : '');
    setUsername(admin ? admin.username || '' : '');
    setEmail(admin ? admin.email || '' : '');
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim() || !username.trim()) {
      setError('Please provide your name and username.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminApi.updateProfile({
        full_name: fullName.trim(),
        username: username.trim(),
        email: email.trim()
      });

      if (res.success && res.admin) {
        setSuccess('Profile details updated successfully!');
        updateAdminData(res.admin);
        setTimeout(() => {
          setIsModalOpen(false);
          setSuccess('');
        }, 1200);
      } else {
        setError(res.message || 'Failed to update profile.');
      }
    } catch (err) {
      setError(err.message || 'Server error.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminApi.changePassword(currentPassword, newPassword, confirmPassword);
      if (res.success) {
        setSuccess('Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setIsModalOpen(false);
          setSuccess('');
        }, 1200);
      } else {
        setError(res.message || 'Failed to update password.');
      }
    } catch (err) {
      setError(err.message || 'Server error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 mx-4 sm:mx-8 mt-4 glass-3d rounded-2xl py-3.5 px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMenu && (
            <button
              onClick={onOpenMenu}
              className="md:hidden p-2 rounded-xl btn-3d-light text-forest shrink-0"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-display font-extrabold text-forest tracking-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-forest/65 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-2 rounded-xl btn-3d-light text-forest/75 hover:text-forest"
              title="Refresh Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          {/* Edit Profile / Password Button */}
          <button
            onClick={() => openModal('profile')}
            className="px-3 sm:px-3.5 py-2 rounded-xl btn-3d-light text-forest text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            title="Edit Admin Name & Settings"
          >
            <User className="w-3.5 h-3.5 text-sage" />
            <span className="hidden sm:inline">Edit Admin Profile</span>
          </button>

          <div
            onClick={() => openModal('profile')}
            className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#CBD5CE]/60 cursor-pointer hover:opacity-85 transition-opacity"
            title="Click to edit profile"
          >
            <div className="w-9 h-9 rounded-full icon-cube-sage text-alabaster font-bold flex items-center justify-center text-xs shrink-0">
              {admin ? (admin.full_name || admin.username).charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="text-left text-xs">
              <span className="font-bold block text-forest leading-none whitespace-nowrap">
                {admin ? admin.full_name || admin.username : 'Administrator'}
              </span>
              <span className="text-[10px] text-forest/50 font-mono">
                @{admin ? admin.username : 'admin'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Profile & Security Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-sm w-full p-6 space-y-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/40">
              <h3 className="font-bold text-forest text-base flex items-center gap-2">
                <Shield className="w-4 h-4 text-sage" />
                Admin Account Settings
              </h3>
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  setError('');
                  setSuccess('');
                }} 
                className="p-1 text-forest/50 hover:text-forest"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="flex rounded-xl bg-palesage p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('profile');
                  setError('');
                  setSuccess('');
                }}
                className={`flex-1 py-1.5 rounded-lg transition-colors ${
                  activeTab === 'profile' ? 'bg-white text-forest shadow-xs' : 'text-forest/60 hover:text-forest'
                }`}
              >
                Change Name &amp; User
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('password');
                  setError('');
                  setSuccess('');
                }}
                className={`flex-1 py-1.5 rounded-lg transition-colors ${
                  activeTab === 'password' ? 'bg-white text-forest shadow-xs' : 'text-forest/60 hover:text-forest'
                }`}
              >
                Change Password
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-terracotta/10 border border-terracotta/20 text-xs text-terracotta-dark flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3 rounded-xl bg-sage/10 border border-sage/20 text-xs text-sage-dark flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* TAB 1: CHANGE NAME & PROFILE */}
            {activeTab === 'profile' && (
              <form onSubmit={handleProfileSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Administrator Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Rajesh Kumar"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Admin Login Username *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. admin or rkumar"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Admin Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="admin@studyhub.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[#CBD5CE] text-xs font-semibold text-forest hover:bg-palesage"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold shadow-xs disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Save Name'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: CHANGE PASSWORD */}
            {activeTab === 'password' && (
              <form onSubmit={handlePasswordSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Current Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    New Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Min 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">
                    Confirm New Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Repeat new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[#CBD5CE] text-xs font-semibold text-forest hover:bg-palesage"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold shadow-xs disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}
    </>
  );
}
