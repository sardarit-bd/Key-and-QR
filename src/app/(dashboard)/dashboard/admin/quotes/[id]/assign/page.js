'use client';

import { useParams } from 'next/navigation';
import AdminQuoteAssignPage from '@/components/dashboard/admin/quotes/AdminQuoteAssignPage';

export default function AssignSingleQuoteRoutePage() {
  const params = useParams();
  const quoteId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  return <AdminQuoteAssignPage quoteId={quoteId} />;
}
