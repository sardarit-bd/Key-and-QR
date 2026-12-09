import api from "@/lib/api";

export const notificationService = {
  async getNotifications({ page = 1, limit = 15, unreadOnly = false } = {}) {
    const params = { page, limit };
    if (unreadOnly) params.unreadOnly = true;
    const { data } = await api.get("/notifications", { params });
    return data?.data || {
      items: [],
      total: 0,
      unreadCount: 0,
      page,
      limit,
      hasMore: false,
    };
  },

  async getUnreadCount() {
    const { data } = await api.get("/notifications/unread-count");
    return data?.data?.unreadCount ?? 0;
  },

  async syncNotifications(since, limit = 50) {
    const params = { limit };
    if (since) params.since = since;
    const { data } = await api.get("/notifications/sync", { params });
    return data?.data || { items: [], unreadCount: 0, syncedAt: new Date().toISOString() };
  },

  async markAsRead(notificationId) {
    const { data } = await api.patch(`/notifications/${notificationId}/read`);
    return data?.data || null;
  },

  async markAllAsRead() {
    const { data } = await api.patch("/notifications/read-all");
    return data?.data || { modifiedCount: 0, unreadCount: 0 };
  },
};

export default notificationService;
