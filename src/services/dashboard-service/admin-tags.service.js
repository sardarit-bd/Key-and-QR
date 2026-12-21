import api from '@/lib/api';

/**
 * Admin Tags Service
 *
 * Integrates with the existing backend tag APIs.
 * Backend takes query params: page, limit, search, isActivated, isActive
 * Endpoints: GET /tags, GET /tags/:tagCode, POST /tags, PATCH /tags/:id
 */
export const adminTagsService = {
  /** Fetch paginated, filterable tags */
  getTags: async ({ page = 1, limit = 10, search = '', batchId = '', isActivated, isActive, status } = {}, { signal } = {}) => {
    const params = { page, limit };

    if (search) params.search = search;
    if (batchId) params.batchId = batchId;
    if (isActivated !== undefined && isActivated !== 'all') {
      params.isActivated = isActivated;
    }
    if (isActive !== undefined && isActive !== 'all') {
      params.isActive = isActive;
    }
    if (status !== undefined && status !== 'all') {
      params.status = status;
    }

    const response = await api.get('/tags', { params, signal });
    const raw = response.data?.data;
    const data = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
    const meta = raw?.meta || response.data?.meta || {
      page: parseInt(page),
      limit: parseInt(limit),
      total: data.length,
      totalPage: Math.ceil(data.length / limit) || 1,
    };
    return {
      data,
      meta,
    };
  },

  /** Get a single tag by code */
  getTagByCode: async (tagCode) => {
    const response = await api.get(`/tags/${tagCode}`);
    return response.data; // { data: tag }
  },

  /** Create a new tag */
  createTag: async (payload) => {
    const response = await api.post('/tags', payload);
    return response.data;
  },

  /** Bulk generate QR tags */
  bulkGenerateTags: async ({ quantity, prefix = 'TAG', batchType = 'production' }) => {
    const response = await api.post('/tags/bulk-generate', { quantity, prefix, batchType });
    return response.data;
  },

  /** Permanently delete a batch and its unused QR tags */
  deleteBatch: async (batchId) => {
    const response = await api.delete(`/tags/batches/${batchId}`);
    return response.data;
  },

  /** Alias for permanent batch deletion */
  deleteBatchTags: async (batchId) => {
    const response = await api.delete(`/tags/batches/${batchId}`);
    return response.data;
  },

  /** Get all batches */
  getAllBatches: async ({ page = 1, limit = 10 } = {}, { signal } = {}) => {
    const response = await api.get('/tags/batches', {
      params: { page, limit },
      signal,
    });
    return response.data;
  },

  /** Get batch details by ID */
  getBatchById: async (batchId) => {
    const response = await api.get(`/tags/batches/${batchId}`);
    return response.data;
  },

  /** Download batch CSV */
  downloadBatchCsv: async (batchId) => {
    const response = await api.get(`/tags/batches/${batchId}/export/csv`, {
      responseType: 'blob',
    });
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MyInspireTag-Batch-${batchId}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /** Download batch ZIP */
  downloadBatchZip: async (batchId) => {
    const response = await api.get(`/tags/batches/${batchId}/export/zip`, {
      responseType: 'blob',
      timeout: 180000,
    });
    const blob = new Blob([response.data], { type: 'application/zip' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MyInspireTag-Batch-${batchId}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /** Bulk delete selected tags */
  bulkDeleteTags: async (tagIds) => {
    const response = await api.post('/tags/bulk-delete', { tagIds });
    return response.data;
  },

  /** Download selected tags CSV */
  downloadSelectedCsv: async (tagIds) => {
    const response = await api.post('/tags/export/csv', { tagIds }, {
      responseType: 'blob',
    });
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `myinspiretag-selected-tags.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /** Download selected tags ZIP */
  downloadSelectedZip: async (tagIds) => {
    const response = await api.post('/tags/export/zip', { tagIds }, {
      responseType: 'blob',
      timeout: 180000,
    });
    const blob = new Blob([response.data], { type: 'application/zip' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MyInspireTag-Selected-QR-Codes.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /** Update a tag (isActive, subscriptionType) */
  updateTag: async (id, payload) => {
    const response = await api.patch(`/tags/${id}`, payload);
    return response.data;
  },

  /** Reset a returned/used tag back to canonical unused state */
  resetTagToUnused: async (id) => {
    const response = await api.post(`/tags/${id}/reset-unused`);
    return response.data;
  },

  /** Permanently delete an unassigned tag */
  deleteTag: async (id) => {
    const response = await api.delete(`/tags/${id}`);
    return response.data;
  },

  /** Fetch assigned tags (activated + with owner) — server-side pagination + filter */
  getAssignedTags: async ({ page = 1, limit = 10, search = '', subscriptionType = '' } = {}) => {
    const params = { page, limit, isActivated: 'true', isActive: 'true' };
    if (search) params.search = search;
    if (subscriptionType && subscriptionType !== 'all') params.subscriptionType = subscriptionType;

    const response = await api.get('/tags', { params });
    const result = response.data?.data;
    return {
      meta: result?.meta || { page: 1, limit, total: 0, totalPage: 0 },
      data: result?.data || [],
    };
  },

  /** Get tag lifecycle stats (database-wide aggregation) */
  getStats: async ({ signal } = {}) => {
    const response = await api.get('/tags/stats', { signal });
    return (
      response.data?.data || {
        total: 0,
        activated: 0,
        pending: 0,
        disabled: 0,
        free: 0,
        subscriber: 0,
        assigned: 0,
        unassigned: 0,
      }
    );
  },

  /** Bulk unassign tags — calls Order module for full synchronization */
  bulkUnassign: async (tagIds) => {
    const response = await api.post('/orders/bulk-unassign', { tagIds });
    return response.data;
  },
};

export default adminTagsService;
