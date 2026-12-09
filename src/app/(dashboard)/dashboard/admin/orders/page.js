'use client';

import { Suspense } from 'react';
import AdminOrdersPage from '@/components/dashboard/admin/orders/AdminOrdersPage';

export default function AdminOrdersRoute() {
  return (
    <Suspense fallback={null}>
      <AdminOrdersPage />
    </Suspense>
  );
}
