'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from "@/components/dashboard/user/layout/Sidebar";
import DashboardTopHeader from "@/components/dashboard/shared/DashboardTopHeader";
import BottomTabBar from "@/components/dashboard/user/layout/BottomTabBar";
import { ThemeProvider } from "@/config/dashboard/engine/ThemeProvider";
import { THEME_IDS } from "@/config/dashboard/themes";
import { useAuthStore } from "@/store/authStore";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar skeleton */}
      <div className="hidden lg:block w-72 h-screen fixed top-0 left-0 bg-sidebar border-r border-sidebar-border">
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
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-10 bg-muted rounded-lg" />
            ))}
          </div>
        </div>
      </div>
      {/* Main content skeleton */}
      <div className="flex-1 lg:ml-72 p-6">
        <div className="space-y-4">
          <div className="h-8 bg-muted rounded w-48" />
          <div className="h-4 bg-muted rounded w-64" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 bg-card rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UserDashboardLayout({ children }) {
  const { user, isInitialized } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleMobileClose = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Auth & role guard: redirect unauthenticated users to login and admins to admin panel
  useEffect(() => {
    if (!hydrated || !isInitialized) return;

    if (!user) {
      const redirectParam = pathname ? `?redirect=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${redirectParam}`);
      return;
    }

    if (user.role === 'admin') {
      router.replace('/dashboard/admin');
    }
  }, [hydrated, isInitialized, user, pathname, router]);

  const showSkeleton = !hydrated || !isInitialized || !user || user.role === 'admin';

  return (
    <ThemeProvider themeId={THEME_IDS.USER_DASHBOARD}>
      {showSkeleton ? (
        <DashboardSkeleton />
      ) : (
        <div className="min-h-screen flex flex-col lg:flex-row bg-background text-foreground font-sans selection:bg-primary/30">
          {/* 1. Sidebar (Desktop Left + Mobile Right Drawer) */}
          <Sidebar
            user={user}
            isMobileOpen={isMobileMenuOpen}
            onMobileClose={handleMobileClose}
          />

          {/* 2. Main Content Container with Unified Top Header */}
          <main className="flex-1 w-full min-w-0 lg:ml-72 transition-[margin] duration-300">
            <DashboardTopHeader
              role="user"
              onMenuClick={() => setIsMobileMenuOpen(true)}
            />
            <div className="pb-[calc(7rem+env(safe-area-inset-bottom,0px))] lg:pb-16">
              {children}
            </div>
          </main>

          {/* 3. Mobile Bottom Tab Bar */}
          <BottomTabBar />
        </div>
      )}
    </ThemeProvider>
  );
}
