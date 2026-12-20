import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { adminTagsService } from '@/services/dashboard-service/admin-tags.service';

export const ADMIN_TAGS_KEYS = {
  all: ['admin-tags'],
  lists: () => ['admin-tags', 'list'],
  list: (filters) => ['admin-tags', 'list', filters],
  stats: ['admin-tags', 'stats'],
  batchesAll: () => ['admin-tags', 'batches'],
  batches: (page, limit, includeArchived = false) => ['admin-tags', 'batches', { page, limit, includeArchived }],
  detail: (code) => ['admin-tags', 'detail', code],
};

/** Fetch paginated + filtered tags */
export function useAdminTags(filters = {}) {
  return useQuery({
    queryKey: ADMIN_TAGS_KEYS.list(filters),
    queryFn: async ({ signal }) => {
      const res = await adminTagsService.getTags(filters, { signal });
      return res; // { data, meta }
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 2,
  });
}

/** Fetch aggregate tag stats */
export function useAdminTagStats() {
  return useQuery({
    queryKey: ADMIN_TAGS_KEYS.stats,
    queryFn: async ({ signal }) => {
      return adminTagsService.getStats({ signal });
    },
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/** Fetch paginated batch history on demand */
export function useAdminTagBatches({ page = 1, limit = 10, includeArchived = false, enabled = true } = {}) {
  return useQuery({
    queryKey: ADMIN_TAGS_KEYS.batches(page, limit, includeArchived),
    queryFn: async ({ signal }) => {
      return adminTagsService.getAllBatches({ page, limit, includeArchived }, { signal });
    },
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/** Fetch a single tag by code */
export function useAdminTagDetail(tagCode, options = {}) {
  return useQuery({
    queryKey: ADMIN_TAGS_KEYS.detail(tagCode),
    queryFn: async () => {
      const res = await adminTagsService.getTagByCode(tagCode);
      return res.data;
    },
    enabled: !!tagCode && options.enabled !== false,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/** Mutations for tag management */
export function useAdminTagActions() {
  const queryClient = useQueryClient();

  const invalidateTagsAndStats = () => {
    queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.lists() });
    queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.stats });
  };

  const invalidateAllTagData = () => {
    invalidateTagsAndStats();
    queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.batchesAll() });
  };

  const createTag = useMutation({
    mutationFn: async (payload) => {
      const res = await adminTagsService.createTag(payload);
      return res.data;
    },
    onSuccess: invalidateTagsAndStats,
  });

  const updateTag = useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await adminTagsService.updateTag(id, payload);
      return res.data;
    },
    onSuccess: invalidateTagsAndStats,
  });

  const bulkGenerateTags = useMutation({
    mutationFn: async ({ quantity, prefix, batchType }) => {
      const res = await adminTagsService.bulkGenerateTags({ quantity, prefix, batchType });
      return res;
    },
    onSuccess: invalidateAllTagData,
  });

  const deleteTag = useMutation({
    mutationFn: async (id) => {
      const res = await adminTagsService.deleteTag(id);
      return res.data;
    },
    onSuccess: invalidateAllTagData,
  });

  const resetTag = useMutation({
    mutationFn: async (id) => {
      const res = await adminTagsService.resetTagToUnused(id);
      return res.data;
    },
    onSuccess: invalidateAllTagData,
  });

  return { createTag, updateTag, bulkGenerateTags, deleteTag, resetTag };
}
