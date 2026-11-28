import React from 'react';
import { 
  LayoutDashboard, Users, BookOpen, Layers, MessageSquare, 
  BarChart3, LogOut, ShieldCheck, ExternalLink 
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export default function AdminSidebar({ activeTab, onTabChange }) {
  const { logout, admin } = useAdminAuth();

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Student Management', icon: Users },
    { id: 'resources', label: 'Resource Management', icon: BookOpen },
    { id: 'subjects', label: 'Curriculum & Subjects', icon: Layers },
    { id: 'feedback', label: 'Feedback & Sheets', icon: MessageSquare },
    { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 }
  ];

  return (
    <aside className="w-64 bg-forest text-alabaster min-h-screen flex flex-col justify-between p-4 border-r border-forest/80 shrink-0">
      <div className="space-y-6">
        
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 py-3 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-sage flex items-center justify-center text-alabaster font-bold shadow-xs">
            <ShieldCheck className="w-6 h-6 text-alabaster" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight block leading-tight">
              StudyHub Admin
            </span>
            <span className="text-[10px] uppercase font-mono text-alabaster/60 tracking-wider">
              Control Center
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-sage text-alabaster shadow-xs'
                    : 'text-alabaster/70 hover:text-alabaster hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-alabaster' : 'text-alabaster/60'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

      </div>

      {/* Footer / User Profile & Logout */}
      <div className="pt-4 border-t border-white/10 space-y-3">
        <a
          href="https://studyhub-two-theta.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-alabaster/80 hover:text-alabaster transition-colors"
        >
          <span>Open Student Portal</span>
          <ExternalLink className="w-3.5 h-3.5 text-alabaster/50" />
        </a>

        <div className="px-3 py-2 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-alabaster truncate max-w-[130px]">
              {admin ? admin.username : 'Admin'}
            </p>
            <span className="text-[10px] text-terracotta-light uppercase font-mono">
              {admin ? admin.role : 'super_admin'}
            </span>
          </div>
          <button
            onClick={logout}
            className="p-1.5 rounded-lg text-alabaster/60 hover:text-terracotta hover:bg-white/5 transition-colors"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
