import { ADMIN_TAGS_KEYS } from '@/hooks/dashboard/useAdminTags';
import { adminTagsService } from '@/services/dashboard-service/admin-tags.service';
import { adminOrdersService } from '@/services/dashboard-service/admin-orders.service';
import { adminUsersService } from '@/services/dashboard-service/admin-users.service';
import { adminProductsService } from '@/services/dashboard-service/admin-products.service';

const PREFETCH_STALE_TIME = 60 * 1000;

/**
 * Prefetches initial TanStack Query data for high-traffic admin routes on hover/focus.
 * Respects staleTime so already-fresh data is never refetched.
 */
export function prefetchAdminRouteData(queryClient, href) {
  if (!queryClient || !href || !href.startsWith('/dashboard/admin')) return;

  if (href === '/dashboard/admin/tags') {
    queryClient.prefetchQuery({
      queryKey: ADMIN_TAGS_KEYS.list({ page: 1, limit: 50 }),
      queryFn: ({ signal }) => adminTagsService.getTags({ page: 1, limit: 50 }, { signal }),
      staleTime: PREFETCH_STALE_TIME,
    });
    queryClient.prefetchQuery({
      queryKey: ADMIN_TAGS_KEYS.stats,
      queryFn: ({ signal }) => adminTagsService.getStats({ signal }),
      staleTime: PREFETCH_STALE_TIME,
    });
  } else if (href === '/dashboard/admin/orders') {
    queryClient.prefetchQuery({
      queryKey: ['admin-orders', 'list', { page: 1, limit: 10 }],
      queryFn: () => adminOrdersService.getOrders({ page: 1, limit: 10 }),
      staleTime: PREFETCH_STALE_TIME,
    });
  } else if (href === '/dashboard/admin/users') {
    queryClient.prefetchQuery({
      queryKey: ['admin-users', 'list', { page: 1, limit: 10 }],
      queryFn: () => adminUsersService.getUsers({ page: 1, limit: 10 }),
      staleTime: PREFETCH_STALE_TIME,
    });
  } else if (href === '/dashboard/admin/products') {
    queryClient.prefetchQuery({
      queryKey: ['admin-products', 'list', { page: 1, limit: 10 }],
      queryFn: () => adminProductsService.getProducts({ page: 1, limit: 10 }),
      staleTime: PREFETCH_STALE_TIME,
    });
  }
}
