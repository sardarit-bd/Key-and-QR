'use client';

import { useState, useEffect, useCallback } from 'react';
import Sidebar from '@/components/dashboard/user/layout/Sidebar';
import DashboardTopHeader from '@/components/dashboard/shared/DashboardTopHeader';
import { ThemeProvider } from '@/config/dashboard/engine/ThemeProvider';
import { THEME_IDS } from '@/config/dashboard/themes';
import { useAuthStore } from '@/store/authStore';
import { useRouter, usePathname } from 'next/navigation';

function AdminDashboardSkeleton({ collapsed = false }) {
  const marginClass = collapsed ? 'lg:ml-20' : 'lg:ml-72';
  return (
    <div className="min-h-screen flex bg-background">
      <div className={`hidden lg:block w-72 h-screen fixed top-0 left-0 bg-sidebar border-r border-sidebar-border transition-all duration-300`}>
        <div className="p-6 space-y-4">
          <div className="h-8 bg-muted rounded w-32" />
          <div className="flex items-center gap-3 mt-6">
            <div className="w-12 h-12 rounded-full bg-muted" />
            <div className="space-y-2">
              <div className="h-4 bg-muted rounded w-24" />
              <div className="h-3 bg-muted rounded w-32" />
            </div>
          </div>
          <div className="mt-6 space-y-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-10 bg-muted rounded-lg" />
            ))}
          </div>
        </div>
      </div>
      <div className={`flex-1 ${marginClass} p-6 transition-all duration-300`}>
        <div className="space-y-4">
          <div className="h-8 bg-muted rounded w-48" />
          <div className="h-4 bg-muted rounded w-64" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-card rounded-xl border border-border" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardLayout({ children }) {
  const { user, isInitialized } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const [hydrated, setHydrated] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleMobileClose = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !isInitialized) return;

    if (!user) {
      const redirectParam = pathname ? `?redirect=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${redirectParam}`);
      return;
    }

    if (user.role !== 'admin') {
      router.replace('/dashboard/user');
    }
  }, [hydrated, isInitialized, user, pathname, router]);

  const marginLeftClass = sidebarCollapsed
    ? 'lg:ml-20'
    : 'lg:ml-72';

  const showSkeleton = !hydrated || !isInitialized || !user || user.role !== 'admin';

  return (
    <ThemeProvider themeId={THEME_IDS.ADMIN_DASHBOARD}>
      {showSkeleton ? (
        <AdminDashboardSkeleton collapsed={!hydrated ? false : sidebarCollapsed} />
      ) : (
        <div className="min-h-screen flex flex-col lg:flex-row overflow-x-clip bg-background text-foreground font-sans selection:bg-primary/30">
          {/* Sidebar (Permanent Left on Desktop, Right-Sliding Drawer on Mobile) */}
          <Sidebar
            user={user}
            isCollapsed={sidebarCollapsed}
            onToggle={(collapsed) => setSidebarCollapsed(collapsed)}
            isMobileOpen={isMobileMenuOpen}
            onMobileClose={handleMobileClose}
          />

          <main className={`flex-1 min-w-0 ${marginLeftClass} transition-[margin] duration-300`}>
            <DashboardTopHeader
              role="admin"
              onMenuClick={() => setIsMobileMenuOpen(true)}
            />
            <div className="min-h-screen">
              {children}
            </div>
          </main>
        </div>
      )}
    </ThemeProvider>
  );
}
