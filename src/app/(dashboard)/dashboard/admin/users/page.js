'use client';

import { Suspense } from 'react';
import AdminUsersPage from '@/components/dashboard/admin/users/AdminUsersPage';

export default function AdminUsersRoute() {
  return (
    <Suspense fallback={null}>
      <AdminUsersPage />
    </Suspense>
  );
}
