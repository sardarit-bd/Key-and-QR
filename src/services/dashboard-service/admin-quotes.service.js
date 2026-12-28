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

  /** Fetch gift records grouped by order */
  getGroupedGifts: async ({ search = '', status = 'all', assignmentStatus = 'all', orderSource = 'all', page = 1, limit = 20 } = {}) => {
    const params = { search, page, limit };
    if (status && status !== 'all') params.status = status;
    if (assignmentStatus && assignmentStatus !== 'all') params.assignmentStatus = assignmentStatus;
    if (orderSource && orderSource !== 'all') params.orderSource = orderSource;
    const response = await api.get('/gifts/grouped', { params });
    return response.data;
  },

  /** Create a standalone manual gift message without creating a fake order */
  createManualGift: async (payload) => {
    const response = await api.post('/gifts/manual', payload);
    return response.data;
  },

  /** Controlled bulk approval of reviewed pending gifts */
  bulkApproveGifts: async ({ giftIds, adminNote = '' }) => {
    const response = await api.post('/gifts/bulk-approve', { giftIds, adminNote });
    return response.data;
  },

  /** Controlled bulk QR tag assignment (supports dryRun preview) */
  bulkAssignTags: async ({ assignments, dryRun = false }) => {
    const response = await api.post('/gifts/bulk-assign-tags', { assignments, dryRun });
    return response.data;
  },

  /** Revise a rejected gift message and return it to pending review */
  reviseRejectedGift: async (giftId, { text, recipientName, giftSenderName, note = '' }) => {
    const response = await api.patch(`/gifts/${giftId}/revise`, {
      text,
      recipientName,
      giftSenderName,
      note,
    });
    return response.data;
  },

  /** Explicitly cancel an unresolved rejected gift (refund tracked separately) */
  cancelRejectedGift: async (giftId, { cancellationReason = '', refundStatus = 'pending_manual', refundReference = '' } = {}) => {
    const response = await api.post(`/gifts/${giftId}/cancel`, {
      cancellationReason,
      refundStatus,
      refundReference,
    });
    return response.data;
  },

  /** Fetch available unassigned physical QR tags for assignment picker (server-side paginated) */
  getAvailableTags: async ({ search = '', page = 1, limit = 20 } = {}) => {
    const params = { unused: true, page, limit };
    const normalizedSearch = String(search ?? '').trim();
    if (normalizedSearch) params.search = normalizedSearch;
    const response = await api.get('/tags', { params });
    return response.data;
  },
};

export default adminQuotesService;
