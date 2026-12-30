'use client';

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Sun,
  Moon,
  Bell,
  Settings,
  Search,
  Menu,
  X,
  UserCircle,
  LogOut,
  Package,
  CreditCard,
  LayoutDashboard,
  Gift,
  Clock,
  Quote,
} from '@/components/icons/dashboardIcons';
import { useTheme } from '@/config/dashboard/engine/ThemeProvider';
import { useAuthStore } from '@/store/authStore';
import { SIDEBAR_CONFIG } from '@/config/sidebar.config';
import NotificationBell from './NotificationBell';
import AnimatedHeaderGreeting from './AnimatedHeaderGreeting';

// ============================================================
// DYNAMIC ROUTE TITLE MAP (Admin & User Dashboards)
// ============================================================

const EXACT_ROUTE_TITLES = {
  // Admin Dashboard
  '/dashboard/admin': 'Overview',
  '/dashboard/admin/users': 'All Users',
  '/dashboard/admin/users/active': 'Active Users',
  '/dashboard/admin/users/suspended': 'Suspended Users',
  '/dashboard/admin/users/admins': 'Administrators',
  '/dashboard/admin/users/moderators': 'Moderators',
  '/dashboard/admin/products': 'Products',
  '/dashboard/admin/product-categories': 'Product Categories',
  '/dashboard/admin/orders': 'Orders',
  '/dashboard/admin/orders/pending-qr': 'Pending Orders',
  '/dashboard/admin/orders/completed': 'Completed Orders',
  '/dashboard/admin/tags': 'QR Tags Management',
  '/dashboard/admin/assignment': 'QR Tag Assign',
  '/dashboard/admin/tags/assigned': 'QR Tag Assigned',
  '/dashboard/admin/quotes': 'All Quotes',
  '/dashboard/admin/quotes/create-visual': 'Create Quotes',
  '/dashboard/admin/quotes/pending': 'Pending Quotes',
  '/dashboard/admin/quotes/approved': 'Approved Quotes',
  '/dashboard/admin/quotes/rejected': 'Rejected Quotes',
  '/dashboard/admin/quotes/assign': 'Assign Quotes',
  '/dashboard/admin/gift-messages': 'Gift Messages',
  '/dashboard/admin/music': 'Music Library',
  '/dashboard/admin/categories': 'Categories',
  '/dashboard/admin/subscriptions': 'Subscriptions',
  '/dashboard/admin/content/homepage-hero': 'Homepage Hero',
  '/dashboard/admin/content/how-it-works': 'How It Works (Home)',
  '/dashboard/admin/content/how-it-works-page': 'How It Works Page',
  '/dashboard/admin/content/shop-hero': 'Shop Hero',
  '/dashboard/admin/content/announcement': 'Announcement Banner',
  '/dashboard/admin/content/announcement-banner': 'Announcement Banner',
  '/dashboard/admin/hero': 'Hero Management',
  '/dashboard/admin/profile': 'Profile',

  // User Dashboard
  '/dashboard/user': 'Overview',
  '/dashboard/user/scan-history': 'Latest Quotes',
  '/dashboard/user/favorites': 'Collection',
  '/dashboard/user/my-quotes': 'Collection',
  '/dashboard/user/submit-quote': 'Submit Quote',
  '/dashboard/user/submit-quote/submit': 'Submit Quote',
  '/dashboard/user/submit-quote/history': 'Submission History',
  '/dashboard/user/orders': 'My Orders',
  '/dashboard/user/premium': 'Subscription',
  '/dashboard/user/my-qr': 'My QR Tags',
  '/dashboard/user/assigned-qr': 'My QR Tags',
  '/dashboard/user/profile': 'Profile',
  '/dashboard/user/profile/notifications': 'Notifications',
  '/dashboard/user/profile/preferences': 'Preferences',
  '/dashboard/user/profile/privacy': 'Privacy & Security',
  '/dashboard/user/profile/help': 'Help & Support',
  '/dashboard/user/profile/about': 'About',
};

function resolvePageTitle(pathname, isAdmin) {
  if (!pathname) return isAdmin ? 'Overview' : 'Overview';
  const normalized = pathname.endsWith('/') && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname;

  if (EXACT_ROUTE_TITLES[normalized]) {
    return EXACT_ROUTE_TITLES[normalized];
  }

  // Dynamic route patterns
  if (/^\/dashboard\/admin\/quotes\/[^/]+\/edit-visual$/.test(normalized)) {
    return 'Edit Quote';
  }

  // Graceful fallback from last segment
  const lastSegment = normalized.split('/').filter(Boolean).pop() || 'Overview';
  return lastSegment
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Flatten role-permitted sidebar items into searchable quick-navigation entries.
 */
function buildSearchableRoutes(isAdmin) {
  const source = isAdmin ? SIDEBAR_CONFIG.adminMenuItems : SIDEBAR_CONFIG.menuItems;
  const entries = [];

  for (const item of source || []) {
    if (item.href) {
      entries.push({
        id: item.id,
        title: item.title,
        section: isAdmin ? 'Admin' : 'Dashboard',
        href: item.href,
        icon: item.icon,
      });
    }
    if (Array.isArray(item.children)) {
      for (const child of item.children) {
        if (child.href) {
          entries.push({
            id: child.id,
            title: child.title,
            section: item.title,
            href: child.href,
            icon: child.icon || item.icon,
          });
        }
      }
    }
  }
  return entries;
}

function getInitials(name = '', email = '') {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function DashboardTopHeader({ role = 'user', onMenuClick }) {
  const pathname = usePathname();
  const router = useRouter();
  const { themeMode, toggleTheme, isMounted } = useTheme();
  const { user, logout } = useAuthStore();

  const isAdmin = role === 'admin' || user?.role === 'admin';
  const isDark = themeMode === 'dark';
  const pageTitle = useMemo(() => resolvePageTitle(pathname, isAdmin), [pathname, isAdmin]);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Dropdown states
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const searchableRoutes = useMemo(() => buildSearchableRoutes(isAdmin), [isAdmin]);
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchableRoutes
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.section.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchQuery, searchableRoutes]);

  // Close popovers on route change
  useEffect(() => {
    setProfileOpen(false);
    setNotifOpen(false);
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
  }, [pathname]);

  // Close popovers on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setNotifOpen(false);
        setSearchFocused(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleThemeToggle = useCallback(
    (e) => {
      const rect = e.currentTarget?.getBoundingClientRect?.();
      const coords = rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : null;
      toggleTheme(coords);
    },
    [toggleTheme]
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      router.push(searchResults[0].href);
      setSearchQuery('');
      setSearchFocused(false);
      setMobileSearchOpen(false);
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
  };

  const avatarUrl =
    typeof user?.profileImage === 'string'
      ? user.profileImage
      : user?.profileImage?.url || null;
  const initials = getInitials(user?.name, user?.email);
  const profileHref = isAdmin ? '/dashboard/admin/profile' : '/dashboard/user/profile';

  return (
    <header
      data-slot="dashboard-top-header"
      className="sticky top-0 z-30 w-full bg-sidebar border-b border-sidebar-border transition-colors"
    >
      <div className="h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
        {/* LEFT SECTION: Mobile menu button + Dynamic Page Title + Animated Greeting */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
          {onMenuClick && (
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                setMobileSearchOpen(false);
                onMenuClick();
              }}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-md text-sidebar-foreground/80 hover:text-sidebar-primary hover:bg-sidebar-accent/60 transition-colors cursor-pointer shrink-0"
            >
              <Menu size={20} />
            </button>
          )}
          <h1 className="text-sm sm:text-base md:text-[17px] font-semibold tracking-wide text-foreground truncate min-w-0 sm:shrink-0 sm:max-w-[220px] md:max-w-none">
            {pageTitle}
          </h1>
          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-4 w-px bg-sidebar-border shrink-0"
          />
          <AnimatedHeaderGreeting
            userName={user?.name}
            className="hidden sm:flex flex-1 max-w-[200px] lg:max-w-[260px]"
          />
        </div>

        {/* RIGHT SECTION: Theme Toggle, Notifications, Admin Settings, Profile Avatar, Search */}
        <div className="flex items-center gap-1 sm:gap-2 md:gap-2.5 shrink-0">
          {/* Mobile Search Trigger (< md) */}
          <button
            type="button"
            onClick={() => {
              setProfileOpen(false);
              setMobileSearchOpen((prev) => !prev);
            }}
            aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
            aria-expanded={mobileSearchOpen}
            className="md:hidden p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer shrink-0"
          >
            {mobileSearchOpen ? <X size={19} /> : <Search size={19} />}
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
            className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          >
            {isMounted && isDark ? <Sun size={19} /> : <Moon size={19} />}
          </button>

          {/* Real-Time Notifications (Unified for Admin & User, zero polling) */}
          <NotificationBell isAdmin={isAdmin} />

          {/* Settings Shortcut (Admin only — links to real /dashboard/admin/profile) */}
          {isAdmin && (
            <Link
              href="/dashboard/admin/profile"
              aria-label="Admin account settings"
              title="Account Settings"
              className="hidden sm:inline-flex p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
            >
              <Settings size={19} active={pathname === '/dashboard/admin/profile'} />
            </Link>
          )}

          {/* Profile Avatar + Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              className="flex items-center justify-center w-9 h-9 rounded-full border border-border bg-muted/60 hover:ring-2 hover:ring-primary/30 transition-all overflow-hidden cursor-pointer shrink-0"
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={user?.name || 'Profile'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-semibold text-foreground">
                  {initials}
                </span>
              )}
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-24px)] rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl p-2 z-50">
                <div className="px-2.5 py-2 border-b border-border/60">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {user?.name || (isAdmin ? 'Administrator' : 'Member')}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user?.email || ''}
                  </p>
                </div>

                <div className="py-1 space-y-0.5">
                  <Link
                    href={profileHref}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                  >
                    <UserCircle size={17} />
                    <span>Profile</span>
                  </Link>

                  {isAdmin ? (
                    <>
                      <Link
                        href="/dashboard/admin"
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                      >
                        <LayoutDashboard size={17} />
                        <span>Overview</span>
                      </Link>
                      <Link
                        href="/dashboard/admin/orders"
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                      >
                        <Package size={17} />
                        <span>Orders</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/dashboard/user/orders"
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                      >
                        <Package size={17} />
                        <span>My Orders</span>
                      </Link>
                      <Link
                        href="/dashboard/user/premium"
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                      >
                        <CreditCard size={17} />
                        <span>Subscription</span>
                      </Link>
                      <Link
                        href="/dashboard/user/profile/preferences"
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                      >
                        <Settings size={17} />
                        <span>Preferences</span>
                      </Link>
                    </>
                  )}
                </div>

                <div className="pt-1 border-t border-border/60">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut size={17} />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop / Tablet Quick Navigation Search (>= md) */}
          <div className="relative hidden md:block" ref={searchRef}>
            <form onSubmit={handleSearchSubmit}>
              <div className="relative flex items-center">
                <Search
                  size={16}
                  className="absolute left-3 text-muted-foreground pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Search..."
                  aria-label="Quick search dashboard sections"
                  className="h-9 w-40 lg:w-56 pl-9 pr-3 rounded-md border border-border/70 bg-muted/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background transition-all"
                />
              </div>
            </form>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl p-1.5 z-50">
                {searchResults.length > 0 ? (
                  searchResults.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                      >
                        {ItemIcon && <ItemIcon size={16} className="text-muted-foreground" />}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{item.title}</p>
                          <p className="truncate text-[11px] text-muted-foreground">{item.section}</p>
                        </div>
                      </Link>
                    );
                  })
                ) : (
                  <p className="px-3 py-2.5 text-xs text-muted-foreground">
                    No matching sections found.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Mobile Search Bar (< md) */}
      {mobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 pt-1 border-t border-border/50 bg-background">
          <form onSubmit={handleSearchSubmit}>
            <div className="relative flex items-center">
              <Search
                size={16}
                className="absolute left-3 text-muted-foreground pointer-events-none"
              />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sections..."
                aria-label="Search dashboard sections"
                className="h-9 w-full pl-9 pr-3 rounded-md border border-border/70 bg-muted/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background"
              />
            </div>
          </form>
          {searchQuery.trim().length > 0 && (
            <div className="mt-2 rounded-xl border border-border bg-popover p-1.5 space-y-0.5">
              {searchResults.length > 0 ? (
                searchResults.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-muted/70 transition-colors"
                    >
                      {ItemIcon && <ItemIcon size={16} className="text-muted-foreground" />}
                      <span className="truncate font-medium text-foreground">{item.title}</span>
                    </Link>
                  );
                })
              ) : (
                <p className="px-2.5 py-2 text-xs text-muted-foreground">
                  No matching sections found.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
