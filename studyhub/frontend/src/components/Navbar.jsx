import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BookOpen, User, LogOut, Menu, X, ExternalLink, LayoutDashboard } from 'lucide-react';

export default function Navbar({ currentPage, onNavigate }) {
  const { student, isAuthenticated, logout, openAuthModal } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Every main navigation link opens in a NEW browser tab as requested
  const navItems = [
    { id: 'home', label: 'Home', href: '/?page=home' },
    { id: 'resources', label: 'Resources', href: '/?page=resources' },
    { id: 'pyqs', label: 'PYQs', href: '/?page=pyqs' },
    { id: 'feedback', label: 'Feedback', href: '/?page=feedback' },
    { id: 'about', label: 'About Us', href: '/?page=about' }
  ];

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-5 lg:px-8 pt-3 pb-1 pointer-events-none">
      <div className="max-w-7xl mx-auto glass-3d rounded-2xl pointer-events-auto transition-all">
        <div className="px-4 sm:px-5 flex items-center justify-between h-[68px] gap-3">

          {/* Logo & Brand with 3D Cube */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/?page=home"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 group focus:outline-none"
            >
              <div className="w-10 h-10 rounded-xl icon-cube-sage flex items-center justify-center text-alabaster group-hover:-translate-y-0.5 transition-transform duration-200">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl font-display font-extrabold tracking-tight text-forest flex items-center gap-1.5 leading-none">
                  StudyHub
                  <span className="inline-block w-2 h-2 rounded-full bg-terracotta shadow-sm"></span>
                </span>
                <span className="text-[10px] font-mono font-semibold text-forest/60 tracking-wider block uppercase mt-1">
                  B.Tech CSE &amp; AIML
                </span>
              </div>
            </a>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 p-1 rounded-xl bg-palesage/65 border border-[#CBD5CE]/60 shrink-0">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-2.5 lg:px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 flex items-center gap-1 ${
                    isActive
                      ? 'bg-white text-sage-dark font-bold shadow-[0_2px_0_rgba(203,213,206,0.9),0_4px_10px_-4px_rgba(28,38,33,0.16)]'
                      : 'text-forest/75 hover:text-forest hover:bg-white/60'
                  }`}
                  title={`${item.label} (Opens in new tab)`}
                >
                  {item.label}
                  <ExternalLink className="w-3 h-3 opacity-35 shrink-0" />
                </a>
              );
            })}
          </nav>

          {/* Right Section: Auth State / Student Profile */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-2 pl-2 border-l border-[#CBD5CE]/60 shrink-0">
                <button
                  onClick={() => onNavigate && onNavigate('dashboard')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    currentPage === 'dashboard'
                      ? 'btn-3d-sage'
                      : 'btn-3d-light text-forest'
                  }`}
                  title="Open My Personal Study Dashboard"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => onNavigate && onNavigate('dashboard')}
                  className="flex items-center gap-2 text-right hover:opacity-85 transition-opacity shrink-0"
                  title="Open My Study Dashboard"
                >
                  <div className="hidden xl:block">
                    <div className="text-xs font-bold text-forest leading-tight whitespace-nowrap">
                      {student.full_name}
                    </div>
                    <div className="text-[10px] text-forest/60 font-mono whitespace-nowrap">
                      {student.user_id} • {student.department === 'aiml' ? 'AI/ML' : 'CSE'}
                    </div>
                  </div>

                  <div className="w-9 h-9 rounded-full icon-cube-forest flex items-center justify-center text-alabaster font-bold text-xs shrink-0">
                    {student.full_name ? student.full_name.charAt(0).toUpperCase() : 'S'}
                  </div>
                </button>

                <button
                  onClick={logout}
                  className="p-2 text-forest/60 hover:text-terracotta hover:bg-terracotta/10 rounded-xl transition-colors shrink-0"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => (onNavigate ? onNavigate('login', { tab: 'login' }) : openAuthModal('login'))}
                  className={`px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 ${
                    currentPage === 'login'
                      ? 'bg-palesage text-sage-dark border border-sage/30'
                      : 'btn-3d-light text-forest'
                  }`}
                >
                  Student Login
                </button>
                <button
                  onClick={() => (onNavigate ? onNavigate('login', { tab: 'register' }) : openAuthModal('register'))}
                  className="px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 btn-3d-sage flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5" />
                  Register
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center md:hidden gap-2 shrink-0">
            {!isAuthenticated ? (
              <button
                onClick={() => (onNavigate ? onNavigate('login', { tab: 'login' }) : openAuthModal('login'))}
                className="px-3 py-1.5 text-xs font-bold rounded-lg btn-3d-sage"
              >
                Login
              </button>
            ) : (
              <button
                onClick={() => onNavigate && onNavigate('dashboard')}
                className="px-2.5 py-1.5 rounded-lg btn-3d-light flex items-center gap-1 text-sage-dark font-bold text-xs"
                title="My Study Dashboard"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </button>
            )}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl btn-3d-light text-forest"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-[#CBD5CE]/60 px-4 pt-3 pb-5 space-y-3 animate-fadeIn">
            <div className="space-y-1.5">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    currentPage === item.id
                      ? 'bg-sage text-alabaster'
                      : 'text-forest bg-white/70 hover:bg-palesage border border-[#CBD5CE]/50'
                  }`}
                >
                  <span>{item.label}</span>
                  <ExternalLink className="w-4 h-4 opacity-50" />
                </a>
              ))}
            </div>

            {isAuthenticated ? (
              <div className="pt-3 border-t border-[#CBD5CE]/50 flex items-center justify-between gap-2">
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    if (onNavigate) onNavigate('dashboard');
                  }}
                  className="text-left"
                >
                  <p className="font-bold text-forest text-sm">{student.full_name}</p>
                  <p className="text-xs text-sage-dark font-semibold">Open My Dashboard • @{student.user_id}</p>
                </button>
                <button
                  onClick={() => {
                    logout();
                    setIsMobileMenuOpen(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-terracotta border border-terracotta/30 rounded-lg bg-white"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="pt-3 grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    if (onNavigate) onNavigate('login', { tab: 'login' });
                    else openAuthModal('login');
                  }}
                  className="w-full py-2.5 text-xs font-bold rounded-xl btn-3d-light text-center"
                >
                  Student Login
                </button>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    if (onNavigate) onNavigate('login', { tab: 'register' });
                    else openAuthModal('register');
                  }}
                  className="w-full py-2.5 text-xs font-bold rounded-xl btn-3d-sage text-center"
                >
                  Register Free
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
