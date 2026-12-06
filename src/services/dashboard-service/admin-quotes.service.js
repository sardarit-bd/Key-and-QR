import api from '@/lib/api';

export const adminQuotesService = {
  /** Fetch main (curated) quotes with search/pagination */
  getQuotes: async ({ search = '', category = 'all', isActive, page = 1, limit = 10 } = {}) => {
    const params = { search, page, limit };
    if (category && category !== 'all') params.category = category;
    if (isActive !== undefined && isActive !== 'all') params.isActive = isActive;
    const response = await api.get('/quotes', { params });
    return response.data;
  },

  /** Fetch pending quotes with status, type ("community" | "gift"), and orderSource filters */
  getPendingQuotes: async ({ search = '', status = 'all', type = '', orderSource = 'all', page = 1, limit = 10 } = {}) => {
    const params = { search, page, limit };
    if (status && status !== 'all') params.status = status;
    if (type) params.type = type;
    if (orderSource && orderSource !== 'all') params.orderSource = orderSource;
    const response = await api.get('/pending-quotes', { params });
    return response.data;
  },

  /** Assign an approved paid gift message to a specific physical QR tag */
  assignGiftToTag: async (id, { tagId, tagCode }) => {
    const response = await api.post(`/pending-quotes/${id}/assign-tag`, {
      ...(tagId ? { tagId } : {}),
      ...(tagCode ? { tagCode } : {}),
    });
    return response.data;
  },

  /** Create a paid manual / Etsy / TikTok gift order */
  createExternalGiftOrder: async (payload) => {
    const response = await api.post('/orders/admin/manual-order', payload);
    return response.data;
  },

  /** Approve a pending quote */
  approveQuote: async (id, adminNote = '') => {
    const response = await api.patch(`/pending-quotes/${id}/approve`, { adminNote });
    return response.data;
  },

  /** Reject a pending quote */
  rejectQuote: async (id, adminNote = '') => {
    const response = await api.patch(`/pending-quotes/${id}/reject`, { adminNote });
    return response.data;
  },

  /** Delete a pending quote */
  deletePendingQuote: async (id) => {
    const response = await api.delete(`/pending-quotes/${id}`);
    return response.data;
  },

  /** Toggle main quote active status */
  toggleQuoteActive: async (id) => {
    const response = await api.patch(`/quotes/${id}/toggle`);
    return response.data;
  },

  /** Delete a main quote */
  deleteQuote: async (id) => {
    const response = await api.delete(`/quotes/${id}`);
    return response.data;
  },
};

export default adminQuotesService;
