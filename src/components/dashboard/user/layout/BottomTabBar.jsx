'use client';

import { Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Home, Sparkles, BookOpen, User, LayoutDashboard, Users, ShoppingBag, Settings } from "@/components/icons/dashboardIcons";
import { useAuthStore } from '@/store/authStore';

const USER_TABS = [
  { id: 'home', label: 'Home', icon: Home, href: '/dashboard/user', exact: true },
  { id: 'collection', label: 'Collection', icon: BookOpen, href: '/dashboard/user/favorites', exact: false },
  { id: 'inspire', label: 'Inspire', icon: Sparkles, href: '/dashboard/user?action=inspire', exact: true, isCenterAction: true },
  { id: 'shop', label: 'Shop', icon: ShoppingBag, href: '/shop', exact: false },
  { id: 'profile', label: 'Profile', icon: User, href: '/dashboard/user/profile', exact: false },
];

const ADMIN_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard/admin', exact: true },
  { id: 'orders', label: 'Orders', icon: ShoppingBag, href: '/dashboard/admin/orders', exact: false },
  { id: 'users', label: 'Users', icon: Users, href: '/dashboard/admin/users', exact: false },
  { id: 'settings', label: 'Settings', icon: Settings, href: '/dashboard/admin/settings', exact: false },
];

/**
 * Inner component — isolates useSearchParams() inside a Suspense boundary so
 * Next.js can statically render pages that include the layout without bailing
 * out. The <Suspense> wrapper is added in the exported BottomTabBar shell below.
 */
function TabBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuthStore();

  const isAdmin = user?.role === 'admin';
  const isAdminRoute = pathname?.startsWith('/dashboard/admin');
  const TABS = isAdmin && isAdminRoute ? ADMIN_TABS : USER_TABS;

  const isActive = (tab) => {
    const onDashboardHome = pathname === '/dashboard/user';
    const hasInspireAction = searchParams?.get('action') === 'inspire';

    if (tab.id === 'home') {
      // Active on dashboard root WITHOUT ?action=inspire (no double-highlight).
      return onDashboardHome && !hasInspireAction;
    }
    if (tab.id === 'inspire') {
      // Active on dashboard root WITH ?action=inspire.
      return onDashboardHome && hasInspireAction;
    }
    if (tab.id === 'shop') {
      return pathname === '/shop' || pathname?.startsWith('/shop/') || pathname?.startsWith('/products/');
    }
    if (tab.id === 'collection') {
      return pathname === '/dashboard/user/favorites' || pathname?.startsWith('/dashboard/user/favorites/');
    }
    if (tab.id === 'profile') {
      return pathname === '/dashboard/user/profile' || pathname?.startsWith('/dashboard/user/profile/');
    }
    if (tab.exact) return pathname === tab.href;
    return pathname?.startsWith(tab.href);
  };

  const gridColsClass = TABS.length === 5 ? 'grid-cols-5' : 'grid-cols-4';

  return (
    <div className={`grid ${gridColsClass} items-end h-16 max-w-lg mx-auto px-2 pb-1.5 overflow-visible`}>
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = isActive(tab);

        if (tab.isCenterAction) {
          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              aria-label={tab.label}
              className="group relative flex flex-col items-center justify-end h-full cursor-pointer select-none focus:outline-none"
            >
              <span
                className={`-mt-6 flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-200 group-active:scale-95 ${
                  active
                    ? 'bg-gradient-to-b from-[#F3DEC0] via-[#E6C79C] to-[#CFA86E] border-[#F7E7CE] text-neutral-950 shadow-[0_6px_20px_rgba(214,185,140,0.45)] -translate-y-0.5'
                    : 'bg-neutral-900 dark:bg-neutral-900 border-[#D6B98C]/80 dark:border-[#E6C79C]/70 text-[#F3DEC0] shadow-[0_6px_18px_rgba(0,0,0,0.28)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.65)] group-hover:-translate-y-0.5 group-hover:border-[#E6C79C]'
                }`}
              >
                <Icon size={21} active={active} className="shrink-0" />
              </span>
              <span
                className={`text-[11px] mt-1 tracking-tight leading-none truncate max-w-full px-0.5 text-center transition-colors ${
                  active
                    ? 'font-bold text-neutral-900 dark:text-[#F3DEC0]'
                    : 'font-semibold text-neutral-700 dark:text-neutral-200 group-hover:text-neutral-900 dark:group-hover:text-white'
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        }

        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center justify-end h-full pb-0.5 cursor-pointer transition-all duration-200 ${
              active
                ? 'text-neutral-900 dark:text-white font-medium'
                : 'text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <Icon size={20} active={active} className="shrink-0" />
            <span className={`text-[11px] mt-1 tracking-tight leading-none truncate max-w-full px-0.5 text-center ${active ? 'font-bold' : 'font-medium'}`}>
              {tab.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Exported shell — renders the fixed nav chrome immediately, then suspends
 * only the interactive tab content while useSearchParams() resolves.
 */
export default function BottomTabBar() {
  const pathname = usePathname();
  const isScanPage =
    pathname?.startsWith('/t/') ||
    pathname?.startsWith('/tag/') ||
    pathname?.startsWith('/TAG-') ||
    pathname?.startsWith('/QR-');

  if (isScanPage) return null;

  return (
    <nav
      data-slot="mobile-bottom-nav"
      aria-label="Bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-50 lg:hidden overflow-visible bg-white/95 dark:bg-neutral-950/90 backdrop-blur-xl border-t border-neutral-200 dark:border-white/10 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.4)] safe-area-bottom"
    >
      <Suspense fallback={<div className="h-16" />}>
        <TabBarInner />
      </Suspense>
    </nav>
  );
}

