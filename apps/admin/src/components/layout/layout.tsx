"use client";

import * as React from "react";
import { Outlet } from "@tanstack/react-router";
import { Sidebar, MobileSidebarOverlay, MobileMenuButton } from "./sidebar";
import { Header } from "./header";

export function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  return (
    <div className="flex h-screen flex-col bg-hm-slate-50 overflow-hidden">
      {/* Header: full width on mobile, padded on desktop to clear sidebar */}
      <Header
        onMenuClick={() => setIsSidebarOpen(true)}
        className="lg:pl-64"
      />

      <div className="flex-1 flex overflow-hidden relative">
        <MobileSidebarOverlay
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
        {/* Main content: reserves sidebar width on desktop via lg:pl-64 */}
        <div className="flex-1 flex flex-col overflow-hidden lg:pl-64 min-w-0">
          <div className="flex-1 overflow-y-auto p-4 lg:p-6">
            <MobileMenuButton onClick={() => setIsSidebarOpen(true)} />
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
