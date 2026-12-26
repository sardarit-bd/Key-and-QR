'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useTheme } from '@/config/dashboard/engine/ThemeProvider';

export default function SidebarHeader({ isCollapsed, isMobile = false }) {
  const { themeMode } = useTheme();

  return (
    <div className="flex items-center justify-center w-full py-1">
      <Link
        href="/"
        aria-label="Dashboard home"
        className={`flex items-center justify-center ${
          isCollapsed ? 'px-1' : 'px-2'
        }`}
      >
        <Image
          src={themeMode === 'light' ? '/logo/MyInspireTag-Logo.png' : '/logo/MyInspireTag-White-Logo.png'}
          alt="MyInspireTag Logo"
          width={185}
          height={85}
          priority
          className={
            isCollapsed
              ? 'h-9 w-auto object-contain'
              : 'h-14 sm:h-16 w-auto object-contain'
          }
        />
      </Link>
    </div>
  );
}
