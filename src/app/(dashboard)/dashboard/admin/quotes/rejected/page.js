import { redirect } from 'next/navigation';

export default function RejectedQuotesRedirect() {
  redirect('/dashboard/admin/quotes/pending?status=rejected');
}
