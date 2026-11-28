import React from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { Shield, Bell, ExternalLink, RefreshCw } from 'lucide-react';

export default function AdminHeader({ title, subtitle, onRefresh }) {
  const { admin } = useAdminAuth();

  return (
    <header className="bg-white border-b border-[#CBD5CE]/50 py-4 px-6 sm:px-8 flex items-center justify-between">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-forest tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-forest/65 mt-0.5">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-3">
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-2 rounded-xl text-forest/60 hover:text-forest hover:bg-palesage transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}

        <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-[#CBD5CE]/60">
          <div className="w-8 h-8 rounded-full bg-sage/15 text-sage font-bold flex items-center justify-center text-xs">
            {admin ? admin.username.charAt(0).toUpperCase() : 'A'}
          </div>
          <div className="text-left text-xs">
            <span className="font-semibold block text-forest leading-none">
              {admin ? admin.full_name || admin.username : 'Administrator'}
            </span>
            <span className="text-[10px] text-forest/50 font-mono">Verified Session</span>
          </div>
        </div>
      </div>
    </header>
  );
}
