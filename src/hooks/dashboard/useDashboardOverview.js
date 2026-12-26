import { useQuery, useQueryClient } from "@tanstack/react-query";
import dashboardService from "@/services/dashboard-service/dashboard.service";
import { useAuthStore } from "@/store/authStore";
import {
    DASHBOARD_KEYS,
    getDashboardOverviewQueryKey,
    shouldFetchDashboardOverview,
    invalidateDashboardOverview,
} from "./dashboardOverview.utils";

export { DASHBOARD_KEYS };

/**
 * Fetch the complete dashboard overview (single API call), scoped per user.
 */
export function useDashboardOverview() {
    const { user, isInitialized } = useAuthStore();

    return useQuery({
        queryKey: getDashboardOverviewQueryKey(user),
        queryFn: async () => {
            const res = await dashboardService.getOverview();
            return res.data;
        },
        enabled: shouldFetchDashboardOverview({ isInitialized, user }),
        staleTime: 30 * 1000, // 30 seconds
        gcTime: 10 * 60 * 1000, // 10 minutes
        retry: 2,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
    });
}

/**
 * Invalidate dashboard cache after mutations
 */
export function useInvalidateDashboard() {
    const queryClient = useQueryClient();
    return () => {
        invalidateDashboardOverview(queryClient);
    };
}
