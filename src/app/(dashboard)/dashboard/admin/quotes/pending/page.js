'use client';

import { Suspense } from 'react';
import AdminPendingQuotesPage from '@/components/dashboard/admin/quotes/AdminPendingQuotesPage';

export default function PendingQuotesRoute() {
  return (
    <Suspense fallback={null}>
      <AdminPendingQuotesPage defaultStatus="pending" />
    </Suspense>
  );
}
