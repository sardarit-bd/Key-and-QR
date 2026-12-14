'use client';

import { useParams } from 'next/navigation';
import CreateProductPage from '@/components/dashboard/admin/products/CreateProductPage';

export default function EditProductRoute() {
  const params = useParams();
  return <CreateProductPage mode="edit" productId={params?.id} />;
}
