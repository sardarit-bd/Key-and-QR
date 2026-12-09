import { redirect } from 'next/navigation';

export default function CompletedOrdersRedirect() {
  redirect('/dashboard/admin/orders?fulfillment=delivered');
}
