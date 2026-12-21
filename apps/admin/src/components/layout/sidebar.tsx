"use client";

import { Link } from "@tanstack/react-router";
import {
  User,
  LayoutDashboard,
  Mail,
  Calendar,
  Shield,
  Menu,
  ChevronLeft,
  Stethoscope,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  {
    name: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Conversaciones",
    href: "/messages",
    icon: Mail,
  },
  {
    name: "Pacientes",
    href: "/patients",
    icon: User,
  },
  {
    name: "Citas",
    href: "/appointments",
    icon: Calendar,
  },
];

const secondaryNavigation = [
  {
    name: "Configuración",
    href: "/settings",
    icon: Shield,
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-hm-slate-200 transition-transform duration-300 transform -translate-x-full lg:translate-x-0",
        isOpen ? "translate-x-0" : "",
        !isOpen && "hidden lg:block",
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between px-4 border-b border-hm-slate-200">
          <Link to="/" className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-hm-navy flex items-center justify-center shadow-lg shadow-hm-tech-blue/20">
              <Stethoscope className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight text-hm-navy">Healthmex</span>
          </Link>
          {!isOpen && (
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-hm-navy hover:bg-hm-slate-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-0.5 p-4">
          <div className="px-3 mb-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Principal</p>
          </div>
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = window.location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "admin-sidebar-item",
                  isActive ? "admin-sidebar-item-active" : "admin-sidebar-item-inactive",
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-hm-tech-blue" : "text-slate-400")} />
                {item.name}
              </Link>
            );
          })}
          <div className="px-3 mt-6 mb-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Sistema</p>
          </div>
          {secondaryNavigation.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.href}
                className="admin-sidebar-item admin-sidebar-item-inactive"
              >
                <Icon className="h-4 w-4 text-slate-400" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-hm-slate-200">
          <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-hm-slate-50 cursor-pointer transition-colors">
            <div className="h-9 w-9 rounded-xl bg-hm-blue-deep flex items-center justify-center">
              <User className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <p className="text-xs font-semibold text-hm-navy">Administrador</p>
              <p className="text-xs text-slate-500">admin@healthmex.mx</p>
            </div>
          </div>
          <div className="mt-3 px-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Estado</p>
            <div className="flex items-center gap-2 px-2 py-1 rounded-lg border border-hm-slate-200 bg-hm-slate-50">
              <span className="h-2 w-2 rounded-full bg-hm-tech-blue" />
              <span className="text-xs text-hm-slate-600">Sistema operativo</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MobileSidebarOverlay({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-40 bg-black/50 lg:hidden backdrop-blur-sm"
      onClick={onClose}
    />
  );
}

export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="lg:hidden p-2 rounded-md text-slate-400 hover:text-hm-navy hover:bg-hm-slate-100"
    >
      <span className="sr-only">Menú</span>
      <Menu className="h-5 w-5" />
    </button>
  );
}
