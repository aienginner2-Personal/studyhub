import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BookOpen, User, LogOut, Menu, X, ExternalLink, LayoutDashboard } from 'lucide-react';

export default function Navbar({ currentPage, onNavigate }) {
  const { student, isAuthenticated, logout, openAuthModal } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Main navigation items
  // As requested: "Every main navigation link should open in a NEW browser tab as requested, while maintaining consistent navigation."
  const navItems = [
    { id: 'home', label: 'Home', href: '/?page=home' },
    { id: 'resources', label: 'Resources', href: '/?page=resources' },
    { id: 'pyqs', label: 'PYQs', href: '/?page=pyqs' },
    { id: 'feedback', label: 'Feedback', href: '/?page=feedback' },
    { id: 'about', label: 'About Us', href: '/?page=about' }
  ];

  return (
    <header className="sticky top-0 z-40 bg-alabaster/95 backdrop-blur-md border-b border-[#CBD5CE]/40 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <a 
              href="/?page=home" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-3 group focus:outline-none"
            >
              <div className="w-11 h-11 rounded-xl bg-sage flex items-center justify-center text-alabaster shadow-sm group-hover:scale-105 transition-transform duration-200">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-bold tracking-tight text-forest flex items-center gap-1.5">
                  StudyHub
                  <span className="inline-block w-2 h-2 rounded-full bg-terracotta"></span>
                </span>
                <span className="text-xs font-medium text-forest/60 tracking-wider block uppercase">
                  B.Tech CSE & AIML
                </span>
              </div>
            </a>
          </div>

          {/* Desktop Navigation Links (Each opens in a NEW browser tab as requested) */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1.5 shrink-0">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    // Also support instant switch if holding Ctrl/Cmd or normal click
                    if (!e.ctrlKey && !e.metaKey && e.button === 0) {
                      // Let standard new-tab link trigger or handle state
                    }
                  }}
                  className={`px-2.5 lg:px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 flex items-center gap-1 ${
                    isActive
                      ? 'bg-palesage text-sage font-semibold shadow-xs'
                      : 'text-forest/80 hover:text-forest hover:bg-palesage/60'
                  }`}
                  title={`${item.label} (Opens in new tab)`}
                >
                  {item.label}
                  <ExternalLink className="w-3 h-3 opacity-40 shrink-0" />
                </a>
              );
            })}
          </nav>

          {/* Right Section: Auth State / Student Profile */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3 shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-2 lg:gap-2.5 pl-2 lg:pl-3 border-l border-[#CBD5CE]/60 shrink-0">
                <button
                  onClick={() => onNavigate && onNavigate('dashboard')}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                    currentPage === 'dashboard'
                      ? 'bg-sage text-alabaster shadow-xs'
                      : 'bg-palesage text-forest hover:bg-sage/20 border border-sage/30'
                  }`}
                  title="Open My Personal Study Dashboard"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => onNavigate && onNavigate('dashboard')}
                  className="flex items-center gap-2.5 text-right hover:opacity-85 transition-opacity shrink-0"
                  title="Open My Study Dashboard"
                >
                  <div className="hidden xl:block">
                    <div className="text-sm font-semibold text-forest leading-tight whitespace-nowrap">
                      {student.full_name}
                    </div>
                    <div className="text-[11px] text-forest/60 font-mono whitespace-nowrap">
                      {student.user_id} • {student.department === 'aiml' ? 'AI/ML' : 'CSE'}
                    </div>
                  </div>

                  <div className="w-9 h-9 rounded-full bg-palesage border border-sage/30 flex items-center justify-center text-sage font-bold text-sm shadow-inner shrink-0">
                    {student.full_name ? student.full_name.charAt(0).toUpperCase() : 'S'}
                  </div>
                </button>

                <button
                  onClick={logout}
                  className="p-2 text-forest/60 hover:text-terracotta hover:bg-terracotta/10 rounded-lg transition-colors shrink-0"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => (onNavigate ? onNavigate('login', { tab: 'login' }) : openAuthModal('login'))}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    currentPage === 'login'
                      ? 'bg-palesage text-sage font-semibold'
                      : 'text-forest hover:text-sage hover:bg-palesage/60'
                  }`}
                >
                  Student Login
                </button>
                <button
                  onClick={() => (onNavigate ? onNavigate('login', { tab: 'register' }) : openAuthModal('register'))}
                  className="px-4 py-2 text-sm font-semibold text-alabaster bg-sage hover:bg-sage-dark rounded-lg shadow-sm hover:shadow transition-all duration-150 flex items-center gap-1.5"
                >
                  <User className="w-4 h-4" />
                  Register
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center md:hidden gap-2">
            {!isAuthenticated ? (
              <button
                onClick={() => (onNavigate ? onNavigate('login', { tab: 'login' }) : openAuthModal('login'))}
                className="px-3 py-1.5 text-xs font-semibold bg-sage text-alabaster rounded-md"
              >
                Login
              </button>
            ) : (
              <button
                onClick={() => onNavigate && onNavigate('dashboard')}
                className="px-2.5 py-1.5 rounded-lg bg-palesage border border-sage/30 flex items-center gap-1.5 text-sage-dark font-bold text-xs"
                title="My Study Dashboard"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </button>
            )}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg text-forest hover:bg-palesage"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-b border-[#CBD5CE]/60 bg-alabaster px-4 pt-2 pb-6 space-y-3">
          <div className="space-y-1">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg text-base font-medium text-forest hover:bg-palesage"
              >
                <span>{item.label}</span>
                <ExternalLink className="w-4 h-4 text-forest/40" />
              </a>
            ))}
          </div>

          {isAuthenticated ? (
            <div className="pt-4 border-t border-[#CBD5CE]/40 flex items-center justify-between">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onNavigate) onNavigate('dashboard');
                }}
                className="text-left"
              >
                <p className="font-semibold text-forest text-sm">{student.full_name}</p>
                <p className="text-xs text-sage font-semibold">Open My Study Dashboard • @{student.user_id}</p>
              </button>
              <button
                onClick={() => {
                  logout();
                  setIsMobileMenuOpen(false);
                }}
                className="px-3 py-1.5 text-xs text-terracotta border border-terracotta/30 rounded-lg"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="pt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onNavigate) onNavigate('login', { tab: 'login' });
                  else openAuthModal('login');
                }}
                className="w-full py-2 text-sm text-center font-medium bg-palesage rounded-lg text-forest"
              >
                Login
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onNavigate) onNavigate('login', { tab: 'register' });
                  else openAuthModal('register');
                }}
                className="w-full py-2 text-sm text-center font-semibold bg-sage text-alabaster rounded-lg"
              >
                Register
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
