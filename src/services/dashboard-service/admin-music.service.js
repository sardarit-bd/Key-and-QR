import api from '@/lib/api';

export const adminMusicService = {
  /** Fetch paginated Music Library with search, category, and status filters */
  getMusic: async ({
    page = 1,
    limit = 15,
    search = '',
    category = 'all',
    status = 'active',
  } = {}) => {
    const params = { page, limit, status };
    if (search && search.trim()) params.search = search.trim();
    if (category && category !== 'all') params.category = category;
    const response = await api.get('/music', { params });
    return response.data;
  },

  /** Fetch single MusicAsset details and live usage count */
  getMusicById: async (id) => {
    const response = await api.get(`/music/${id}`);
    return response.data;
  },

  /** Fetch paginated Quotes referencing a MusicAsset (lightweight summaries) */
  getMusicUsage: async (id, { page = 1, limit = 10 } = {}) => {
    const response = await api.get(`/music/${id}/usage`, { params: { page, limit } });
    return response.data;
  },

  /** Upload a single audio file (field: "audio", max 10 MB) */
  uploadMusic: async ({ file, title = '', category = '', onUploadProgress } = {}) => {
    const formData = new FormData();
    formData.append('audio', file);
    if (title && title.trim()) formData.append('title', title.trim());
    if (category && category.trim()) formData.append('category', category.trim());

    const response = await api.post('/music/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return response.data;
  },

  /** Update editable metadata (title, category) */
  updateMusic: async (id, { title, category }) => {
    const payload = {};
    if (title !== undefined) payload.title = title;
    if (category !== undefined) payload.category = category;
    const response = await api.patch(`/music/${id}`, payload);
    return response.data;
  },

  /** Archive or restore a MusicAsset */
  toggleArchiveMusic: async (id, archived) => {
    const payload = typeof archived === 'boolean' ? { archived } : {};
    const response = await api.patch(`/music/${id}/archive`, payload);
    return response.data;
  },

  /** Safe delete (only succeeds if backend confirms unused; returns 409 if referenced) */
  deleteMusic: async (id) => {
    const response = await api.delete(`/music/${id}`);
    return response.data;
  },
};

export default adminMusicService;
