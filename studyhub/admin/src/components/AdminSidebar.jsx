import React from 'react';
import {
  LayoutDashboard, Users, BookOpen, Layers, MessageSquare,
  BarChart3, LogOut, ShieldCheck, ExternalLink, X
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export default function AdminSidebar({ activeTab, onTabChange, mobileOpen = false, onCloseMobile }) {
  const { logout, admin } = useAdminAuth();

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Student Management', icon: Users },
    { id: 'resources', label: 'Resource Management', icon: BookOpen },
    { id: 'subjects', label: 'Curriculum & Subjects', icon: Layers },
    { id: 'feedback', label: 'Feedback & Sheets', icon: MessageSquare },
    { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 }
  ];

  const handleSelect = (id) => {
    onTabChange(id);
    if (onCloseMobile) onCloseMobile();
  };

  const sidebarContent = (
    <aside className="w-64 h-full md:h-screen overflow-y-auto bg-gradient-to-b from-[#23312A] via-forest to-[#131B17] text-alabaster flex flex-col justify-between p-4 border-r border-white/10 shadow-[8px_0_28px_-14px_rgba(28,38,33,0.45)] shrink-0">
      <div className="space-y-6">

        {/* Brand */}
        <div className="flex items-center justify-between gap-2 px-1.5 py-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl icon-cube-sage flex items-center justify-center text-alabaster shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-display font-extrabold tracking-tight block leading-tight">
                StudyHub Admin
              </span>
              <span className="text-[10px] uppercase font-mono text-sage-light tracking-wider">
                Control Center
              </span>
            </div>
          </div>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-alabaster/65 hover:text-white hover:bg-white/10"
              aria-label="Close Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'btn-3d-sage text-white'
                    : 'text-alabaster/70 hover:text-alabaster hover:bg-white/8'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-alabaster/55'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

      </div>

      {/* Footer / User Profile & Logout */}
      <div className="pt-4 border-t border-white/10 space-y-3">
        <a
          href="https://bsacet-studyhub.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs font-semibold text-alabaster/90 hover:text-white transition-all"
        >
          <span>Open Student Portal</span>
          <ExternalLink className="w-3.5 h-3.5 text-sage-light" />
        </a>

        <div className="px-3 py-2.5 rounded-xl bg-black/20 border border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-alabaster truncate">
              {admin ? admin.username : 'Admin'}
            </p>
            <span className="text-[10px] text-terracotta-light uppercase font-mono block">
              {admin ? admin.role : 'super_admin'}
            </span>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg text-alabaster/65 hover:text-terracotta-light hover:bg-white/10 transition-colors shrink-0"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sticky Sidebar */}
      <div className="hidden md:block shrink-0 md:sticky md:top-0 md:h-screen">{sidebarContent}</div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex animate-fadeIn">
          <div
            className="fixed inset-0 bg-forest/65 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
