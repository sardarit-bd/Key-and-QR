import { redirect } from 'next/navigation';

export default function ModeratorUsersRoleRedirect() {
  redirect('/dashboard/admin/users?role=moderator');
}
