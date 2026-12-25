export const DASHBOARD_KEYS = {
  overview: ["dashboard", "overview"],
};

/**
 * Returns a user-scoped TanStack Query key for the dashboard overview while
 * preserving `DASHBOARD_KEYS.overview` as the stable prefix for invalidation.
 *
 * @param {object | null | undefined} user
 * @returns {string[]}
 */
export function getDashboardOverviewQueryKey(user) {
  const userId = user?._id || user?.id || "anonymous";
  return [...DASHBOARD_KEYS.overview, String(userId)];
}

/**
 * Prevents the authenticated dashboard overview query from executing before
 * auth initialization completes or when no authenticated user is present.
 *
 * @param {{ isInitialized: boolean, user: object | null | undefined }} params
 * @returns {boolean}
 */
export function shouldFetchDashboardOverview({ isInitialized, user }) {
  return Boolean(isInitialized && (user?._id || user?.id));
}

/**
 * Invalidates all user-scoped dashboard overview queries via the shared prefix.
 *
 * @param {import("@tanstack/react-query").QueryClient} queryClient
 */
export function invalidateDashboardOverview(queryClient) {
  if (!queryClient || typeof queryClient.invalidateQueries !== "function") {
    return;
  }
  return queryClient.invalidateQueries({ queryKey: DASHBOARD_KEYS.overview });
}
