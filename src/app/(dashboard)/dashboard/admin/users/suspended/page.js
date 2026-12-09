import { redirect } from 'next/navigation';

export default function SuspendedUsersRedirect() {
  redirect('/dashboard/admin/users?status=suspended');
}
