"use client";

import { Bell, User as UserIcon } from "lucide-react";

export function Header({ onMenuClick, className }: { onMenuClick: () => void; className?: string }) {
  return (
    <header className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-hm-slate-200 bg-white/80 backdrop-blur-md px-4 ${className ?? ""}`}>
      <div className="flex items-center gap-1">
        <button
          onClick={onMenuClick}
          className="p-1.5 rounded-md text-slate-400 hover:text-hm-navy hover:bg-hm-slate-100 transition-colors"
        >
          <span className="sr-only">Menú</span>
          <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2">
          <Bell className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-medium text-slate-600">0 notificaciones</span>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-hm-slate-200 px-2 py-1 bg-white shadow-sm">
          <div className="h-8 w-8 rounded-full bg-hm-navy flex items-center justify-center shadow-md shadow-hm-tech-blue/15">
            <UserIcon className="h-4 w-4 text-white" />
          </div>
          <div className="hidden sm:flex flex-col items-end">
            <p className="text-xs font-semibold text-hm-navy">Dr. Carlos Méndez</p>
            <p className="text-xs text-slate-500">Administrador</p>
          </div>
        </div>
      </div>
    </header>
  );
}
