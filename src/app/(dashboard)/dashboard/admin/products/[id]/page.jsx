'use client';

import { useParams } from 'next/navigation';
import ViewProductPage from '@/components/dashboard/admin/products/ViewProductPage';

export default function ViewProductRoute() {
  const params = useParams();
  return <ViewProductPage productId={params?.id} />;
}
