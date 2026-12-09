import { redirect } from 'next/navigation';

export default function PendingQROrdersRedirect() {
  redirect('/dashboard/admin/orders?tagAssignment=pending_assignment');
}
