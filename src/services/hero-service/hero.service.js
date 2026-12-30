import api from '@/lib/api';

/**
 * Hero Section Service
 * Public GET /hero (singleton content) + Admin PUT /hero and upload.
 */
export const heroService = {
  /**
   * Get the public hero content (singleton).
   * GET /hero
   */
  getHero: async () => {
    const response = await api.get('/hero');
    return response.data; // { success, message, data }
  },

  /**
   * Get homepage hero content.
   * GET /hero/homepage-hero
   */
  getHomepageHero: async () => {
    const response = await api.get('/hero/homepage-hero');
    return response.data;
  },

  /**
   * Update the hero content (admin only).
   * PUT /hero
   */
  updateHero: async (payload) => {
    const response = await api.put('/hero', payload);
    return response.data; // { success, message, data }
  },

  /**
   * Update homepage hero content (admin only).
   * PUT /hero/homepage-hero
   */
  updateHomepageHero: async (payload) => {
    const response = await api.put('/hero/homepage-hero', payload);
    return response.data;
  },

  /**
   * Get Hero draft & publishing metadata (admin only).
   * GET /hero/draft
   */
  getHeroDraft: async () => {
    const response = await api.get('/hero/draft');
    return response.data;
  },

  /**
   * Save Hero draft without modifying published Hero (admin only).
   * PUT /hero/draft
   */
  saveHeroDraft: async (payload, expectedVersion = null) => {
    const body =
      expectedVersion != null ? { ...payload, expectedVersion: Number(expectedVersion) } : payload;
    const response = await api.put('/hero/draft', body);
    return response.data;
  },

  /**
   * Publish current Hero draft to live (admin only).
   * POST /hero/publish
   */
  publishHeroDraft: async () => {
    const response = await api.post('/hero/publish');
    return response.data;
  },

  /**
   * Reset Hero draft back to last published config (admin only).
   * POST /hero/draft/reset
   */
  resetHeroDraft: async () => {
    const response = await api.post('/hero/draft/reset');
    return response.data;
  },

  /**
   * Reset Hero draft to system defaults without publishing (admin only).
   * POST /hero/draft/reset-defaults
   */
  resetHeroToDefaults: async () => {
    const response = await api.post('/hero/draft/reset-defaults');
    return response.data;
  },

  /**
   * Get the public How It Works content (published only).
   * GET /hero/how-it-works
   */
  getHowItWorks: async () => {
    const response = await api.get('/hero/how-it-works');
    return response.data;
  },

  /**
   * Get How It Works draft & publishing metadata (admin only).
   * GET /hero/how-it-works/draft
   */
  getHowItWorksDraft: async () => {
    const response = await api.get('/hero/how-it-works/draft');
    return response.data;
  },

  /**
   * Save How It Works draft without modifying published content (admin only).
   * PUT /hero/how-it-works/draft
   */
  saveHowItWorksDraft: async (payload, expectedVersion = null) => {
    const body =
      expectedVersion != null ? { ...payload, expectedVersion: Number(expectedVersion) } : payload;
    const response = await api.put('/hero/how-it-works/draft', body);
    return response.data;
  },

  /**
   * Publish How It Works draft to live (admin only).
   * POST /hero/how-it-works/publish
   */
  publishHowItWorksDraft: async () => {
    const response = await api.post('/hero/how-it-works/publish');
    return response.data;
  },

  /**
   * Reset How It Works draft back to last published config (admin only).
   * POST /hero/how-it-works/draft/reset
   */
  resetHowItWorksDraft: async () => {
    const response = await api.post('/hero/how-it-works/draft/reset');
    return response.data;
  },

  /**
   * Reset How It Works draft to system defaults without publishing (admin only).
   * POST /hero/how-it-works/draft/reset-defaults
   */
  resetHowItWorksToDefaults: async () => {
    const response = await api.post('/hero/how-it-works/draft/reset-defaults');
    return response.data;
  },

  /**
   * Dedicated /how-it-works Page CMS (completely independent from Homepage How It Works)
   */
  getHowItWorksPage: async () => {
    const response = await api.get('/hero/how-it-works-page');
    return response.data;
  },

  getHowItWorksPageDraft: async () => {
    const response = await api.get('/hero/how-it-works-page/draft');
    return response.data;
  },

  saveHowItWorksPageDraft: async (payload, expectedVersion = null) => {
    const body =
      expectedVersion != null ? { ...payload, expectedVersion: Number(expectedVersion) } : payload;
    const response = await api.put('/hero/how-it-works-page/draft', body);
    return response.data;
  },

  publishHowItWorksPageDraft: async () => {
    const response = await api.post('/hero/how-it-works-page/publish');
    return response.data;
  },

  resetHowItWorksPageDraft: async () => {
    const response = await api.post('/hero/how-it-works-page/draft/reset');
    return response.data;
  },

  resetHowItWorksPageToDefaults: async () => {
    const response = await api.post('/hero/how-it-works-page/draft/reset-defaults');
    return response.data;
  },

  /**
   * Get the public shop hero image data.
   * GET /hero/shop-hero
   */
  getShopHero: async () => {
    const response = await api.get('/hero/shop-hero');
    return response.data; // { success, message, data: { imageUrl, publicId } }
  },

  /**
   * Update shop hero image data (admin only).
   * PUT /hero/shop-hero
   */
  updateShopHero: async (payload) => {
    const response = await api.put('/hero/shop-hero', payload);
    return response.data;
  },

  /**
   * Shop Banner Draft, Publish & Reset workflow (Phase 4B)
   */
  getShopHeroDraft: async () => {
    const response = await api.get('/hero/shop-hero/draft');
    return response.data;
  },

  saveShopHeroDraft: async (payload, expectedVersion = null) => {
    const body =
      expectedVersion != null ? { ...payload, expectedVersion: Number(expectedVersion) } : payload;
    const response = await api.put('/hero/shop-hero/draft', body);
    return response.data;
  },

  publishShopHeroDraft: async () => {
    const response = await api.post('/hero/shop-hero/publish');
    return response.data;
  },

  resetShopHeroDraft: async () => {
    const response = await api.post('/hero/shop-hero/draft/reset');
    return response.data;
  },

  resetShopHeroToDefaults: async () => {
    const response = await api.post('/hero/shop-hero/draft/reset-defaults');
    return response.data;
  },

  /**
   * Upload a new hero image (admin only).
   * POST /hero/upload-image → { url, publicId }
   */
  uploadHeroImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await api.post('/hero/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data || response.data;
  },

  /**
   * Request a short-lived Cloudinary signed upload payload for direct video uploads.
   * POST /hero/upload-signature
   */
  getHeroUploadSignature: async (folder = 'hero/videos') => {
    const response = await api.post('/hero/upload-signature', { folder });
    return response.data?.data || response.data;
  },

  /**
   * Direct-to-Cloudinary video upload using backend-signed parameters.
   * Never exposes API secret and reports live upload progress.
   */
  uploadHeroVideo: async (file, { folder = 'hero/videos', onProgress } = {}) => {
    const { validateHeroVideoFile, buildCloudinaryVideoUploadPayload } = await import(
      '@/components/public/home/heroMedia.utils'
    );

    const sig = await heroService.getHeroUploadSignature(folder);
    const maxBytes = sig?.maxFileSizeBytes || 50 * 1024 * 1024;
    const validationErr = validateHeroVideoFile(file, maxBytes);
    if (validationErr) {
      throw new Error(validationErr);
    }

    const { uploadUrl, fields } = buildCloudinaryVideoUploadPayload(file, sig);
    const formData = new FormData();
    Object.entries(fields).forEach(([k, v]) => formData.append(k, v));

    const uploaded = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', uploadUrl);
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && typeof onProgress === 'function') {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };
      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
            resolve({
              url: parsed.secure_url,
              publicId: parsed.public_id || '',
              serverSizeEnforcement: Boolean(sig?.serverSizeEnforcement),
            });
          } else {
            reject(new Error(parsed?.error?.message || 'Cloudinary video upload failed.'));
          }
        } catch {
          reject(new Error('Invalid response from media upload server.'));
        }
      };
      xhr.onerror = () => reject(new Error('Network error during video upload.'));
      xhr.send(formData);
    });

    return uploaded;
  },

  /**
   * Get the public announcement banner content.
   * GET /content/announcement-banner
   */
  getAnnouncementBanner: async () => {
    const response = await api.get('/content/announcement-banner');
    return response.data; // { success, message, data: { text, isEnabled, linkUrl, backgroundColor, textColor, isDismissible } }
  },

  /**
   * Update announcement banner content (admin only).
   * PUT /admin/content/announcement-banner
   */
  updateAnnouncementBanner: async (payload) => {
    const response = await api.put('/admin/content/announcement-banner', payload);
    return response.data;
  },
};

export default heroService;

