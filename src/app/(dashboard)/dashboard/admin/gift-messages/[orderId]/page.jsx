'use client';

import { useParams } from 'next/navigation';
import AdminGiftOrderDetailsPage from '@/components/dashboard/admin/gift-messages/AdminGiftOrderDetailsPage';

export default function GiftOrderDetailsRoute() {
  const params = useParams();
  return <AdminGiftOrderDetailsPage orderId={params?.orderId} />;
}
