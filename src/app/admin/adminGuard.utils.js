/**
 * Pure access-control decision helper for standalone /admin/* routes.
 * Ensures protected children never render before hydration, auth initialization,
 * and admin role verification complete.
 *
 * @param {{ hydrated: boolean, isInitialized: boolean, user: object | null, pathname?: string }} params
 * @returns {{ allowRender: boolean, redirectTo: string | null }}
 */
export function evaluateStandaloneAdminAccess({ hydrated, isInitialized, user, pathname = '' }) {
  if (!hydrated || !isInitialized) {
    return { allowRender: false, redirectTo: null };
  }

  if (!user) {
    const redirectParam = pathname ? `?redirect=${encodeURIComponent(pathname)}` : '';
    return { allowRender: false, redirectTo: `/login${redirectParam}` };
  }

  if (user.role !== 'admin') {
    return { allowRender: false, redirectTo: '/dashboard/user' };
  }

  return { allowRender: true, redirectTo: null };
}
