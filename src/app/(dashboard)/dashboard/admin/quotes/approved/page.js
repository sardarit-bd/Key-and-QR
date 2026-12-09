import { redirect } from 'next/navigation';

export default function ApprovedQuotesRedirect() {
  redirect('/dashboard/admin/quotes/pending?status=approved');
}
