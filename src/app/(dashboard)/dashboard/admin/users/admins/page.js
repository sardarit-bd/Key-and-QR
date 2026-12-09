import { redirect } from 'next/navigation';

export default function AdminUsersRoleRedirect() {
  redirect('/dashboard/admin/users?role=admin');
}
