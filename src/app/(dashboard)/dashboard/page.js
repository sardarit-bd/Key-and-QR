import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { jwtVerify } from 'jose';

/**
 * Helper to extract verified user role from access token cookie
 */
async function getUserRoleFromCookie() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;
    if (!token) return null;

    const secret = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload?.role || null;
  } catch {
    return null;
  }
}

/**
 * /dashboard → role-aware redirect:
 * - Admin → /dashboard/admin
 * - Authenticated User → /dashboard/user
 * - Expired accessToken with refreshToken → /dashboard/user (layout shows skeleton while client refreshes)
 * - Unauthenticated (no valid token and no refreshToken) → /login
 */
export default async function NewDashboardPage() {
  const cookieStore = await cookies();
  const role = await getUserRoleFromCookie();
  if (role === 'admin') {
    redirect('/dashboard/admin');
  }
  if (role) {
    redirect('/dashboard/user');
  }

  const hasRefreshToken = Boolean(cookieStore.get('refreshToken')?.value);
  if (hasRefreshToken) {
    redirect('/dashboard/user');
  }

  redirect('/login?redirect=%2Fdashboard');
}
