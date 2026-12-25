'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { evaluateStandaloneAdminAccess } from './adminGuard.utils';

export default function StandaloneAdminLayout({ children }) {
  const { user, isInitialized } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const { allowRender, redirectTo } = evaluateStandaloneAdminAccess({
    hydrated,
    isInitialized,
    user,
    pathname,
  });

  useEffect(() => {
    if (redirectTo) {
      router.replace(redirectTo);
    }
  }, [redirectTo, router]);

  if (!allowRender) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-white">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-t-white" />
      </div>
    );
  }

  return children;
}
