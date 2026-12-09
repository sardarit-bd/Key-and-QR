import { redirect } from 'next/navigation';

export default function ActiveUsersRedirect() {
  redirect('/dashboard/admin/users?status=active');
}
