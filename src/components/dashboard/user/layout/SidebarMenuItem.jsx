'use client';

import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { prefetchAdminRouteData } from '@/utils/adminPrefetch';

export default function SidebarMenuItem({
  id,
  title,
  icon: Icon,
  href,
  isActive,
  isCollapsed,
  badge,
  onClick,
}) {
  const queryClient = useQueryClient();

  return (
    <Link
      href={href}
      onClick={onClick}
      onMouseEnter={() => prefetchAdminRouteData(queryClient, href)}
      onFocus={() => prefetchAdminRouteData(queryClient, href)}
      className={`
        group relative flex items-center gap-3.5 px-4 py-2.5 rounded-lg text-[14px] font-medium
        transition-all duration-200 cursor-pointer
        ${isActive
          ? 'bg-sidebar-accent text-sidebar-primary'
          : 'text-sidebar-foreground hover:text-sidebar-primary hover:bg-sidebar-accent/60'
        }
        ${isCollapsed ? 'justify-center px-0' : ''}
      `}
      aria-current={isActive ? 'page' : undefined}
      aria-label={isCollapsed ? title : undefined}
    >
      {/* Active indicator */}
      {isActive && !isCollapsed && (
        <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
      )}

      <Icon
        size={20}
        strokeWidth={isActive ? 2 : 1.75}
        className={`flex-shrink-0 transition-all duration-200 ${
          isActive
            ? 'text-sidebar-primary'
            : 'text-sidebar-foreground group-hover:text-sidebar-primary group-hover:scale-105'
        }`}
      />

      {!isCollapsed && (
        <span className="flex-1 truncate tracking-wide">{title}</span>
      )}

      {/* Badge for premium items */}
      {badge && !isCollapsed && (
        <span className="text-[8px] px-2 py-0.5 rounded-full bg-gradient-to-r from-accent to-accent/80 text-accent-foreground font-semibold uppercase tracking-wider">
          {badge}
        </span>
      )}

      {/* Tooltip for collapsed */}
      {isCollapsed && (
        <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg">
          {title}
          {badge && (
            <span className="ml-1 text-[8px] px-1 py-0.5 rounded bg-accent text-accent-foreground">
              {badge}
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
