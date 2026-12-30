'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import heroService from '@/services/hero-service/hero.service';

export const HERO_KEYS = {
  all: ['hero'],
  content: ['hero', 'content'],
  draft: ['hero', 'draft'],
  howItWorks: ['hero', 'how-it-works'],
  howItWorksDraft: ['hero', 'how-it-works', 'draft'],
  howItWorksPage: ['hero', 'how-it-works-page'],
  howItWorksPageDraft: ['hero', 'how-it-works-page', 'draft'],
  shop: ['hero', 'shop'],
  shopDraft: ['hero', 'shop', 'draft'],
  announcement: ['hero', 'announcement-banner'],
};

const DEFAULT_HERO = {
  key: 'homepage-hero',
  eyebrow: 'ONE SCAN. A BETTER YOU.',
  title: 'Carry inspiration.\nShare what matters.',
  description:
    'A meaningful shell charm with a surprise inside. Scan to discover daily inspiration, heartfelt messages, and moments that stay with you.',
  primaryCta: { label: 'Shop Collection', href: '/shop' },
  secondaryCta: { label: 'How It Works', href: '/how-it-works' },
  heroImage: { url: '/hero/hero-bg.webp', publicId: '', alt: '' },
  mediaType: 'image',
  desktopMedia: { url: '', publicId: '', posterUrl: '', alt: '' },
  mobileMedia: { url: '', publicId: '', posterUrl: '', alt: '' },
  overlay: { enabled: true, opacity: 0.85, color: '#FAF9F7' },
  layout: { textAlign: 'left', verticalAlign: 'center' },
  visibility: { showEyebrow: true, showSecondaryCta: true, showFeatures: true },
  features: [
    { icon: 'Gift', title: 'Gift a Personal Message', description: '', enabled: true, order: 1 },
    { icon: 'Sun', title: 'Discover Daily Inspiration', description: '', enabled: true, order: 2 },
    { icon: 'Heart', title: 'Keep What Matters', description: '', enabled: true, order: 3 },
  ],
  enabled: true,
};

const DEFAULT_SHOP_HERO = {
  imageUrl: '',
  publicId: '',
};

const DEFAULT_ANNOUNCEMENT_BANNER = {
  isEnabled: true,
  backgroundColor: '#000000',
  textColor: '#ffffff',
  isDismissible: true,
  rotationSpeed: 5,
  messages: [
    { text: 'FREE SHIPPING ON ORDERS OVER $50', icon: 'Truck', linkUrl: '/shop', enabled: true },
    { text: 'GET 10% OFF YOUR FIRST ORDER', icon: 'Gift', linkUrl: '/shop', enabled: true },
    { text: '24/7 CUSTOMER SUPPORT', icon: 'Clock', linkUrl: '/how-it-works', enabled: true },
  ],
  text: 'FREE SHIPPING ON ORDERS OVER $50',
  linkUrl: '',
};

/**
 * Fetch the singleton homepage hero content.
 * Returns the data payload.
 */
export function useHeroContent(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.content,
    queryFn: async () => {
      const res = await heroService.getHero();
      return res?.data || null;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

/**
 * Alias for useHeroContent.
 */
export const useHomepageHeroContent = useHeroContent;

/**
 * Admin mutation: save homepage hero content.
 * Invalidates the hero cache so the public site refreshes.
 */
export function useUpdateHero() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: HERO_KEYS.all });
  };

  return useMutation({
    mutationFn: async (payload) => {
      const res = await heroService.updateHero(payload);
      return res?.data || res;
    },
    onSettled: invalidate,
  });
}

/**
 * Alias for useUpdateHero.
 */
export const useUpdateHomepageHero = useUpdateHero;

export function useHeroDraft(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.draft,
    queryFn: async () => {
      const res = await heroService.getHeroDraft();
      return res?.data || null;
    },
    enabled,
    staleTime: 30 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useSaveHeroDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, expectedVersion }) => {
      const res = await heroService.saveHeroDraft(payload, expectedVersion);
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.draft, data);
    },
  });
}

export function usePublishHeroDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.publishHeroDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.draft, data);
      queryClient.invalidateQueries({ queryKey: HERO_KEYS.all });
    },
  });
}

export function useResetHeroDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetHeroDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.draft, data);
    },
  });
}

export function useResetHeroToDefaults() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetHeroToDefaults();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.draft, data);
    },
  });
}

/**
 * Fetch the public published How It Works content.
 * Never reads admin draft endpoints.
 */
export function useHowItWorksContent(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.howItWorks,
    queryFn: async () => {
      const res = await heroService.getHowItWorks();
      return res?.data || null;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useHowItWorksDraft(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.howItWorksDraft,
    queryFn: async () => {
      const res = await heroService.getHowItWorksDraft();
      return res?.data || null;
    },
    enabled,
    staleTime: 30 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useSaveHowItWorksDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, expectedVersion }) => {
      const res = await heroService.saveHowItWorksDraft(payload, expectedVersion);
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksDraft, data);
    },
  });
}

export function usePublishHowItWorksDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.publishHowItWorksDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksDraft, data);
      queryClient.invalidateQueries({ queryKey: HERO_KEYS.howItWorks });
      queryClient.invalidateQueries({ queryKey: HERO_KEYS.all });
    },
  });
}

export function useResetHowItWorksDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetHowItWorksDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksDraft, data);
    },
  });
}

export function useResetHowItWorksToDefaults() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetHowItWorksToDefaults();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksDraft, data);
    },
  });
}

/**
 * Independent Dedicated /how-it-works Page CMS hooks
 * Completely isolated from Homepage howItWorks queries.
 */
export function useHowItWorksPageContent(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.howItWorksPage,
    queryFn: async () => {
      const res = await heroService.getHowItWorksPage();
      return res?.data || null;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useHowItWorksPageDraft(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.howItWorksPageDraft,
    queryFn: async () => {
      const res = await heroService.getHowItWorksPageDraft();
      return res?.data || null;
    },
    enabled,
    staleTime: 30 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useSaveHowItWorksPageDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, expectedVersion }) => {
      const res = await heroService.saveHowItWorksPageDraft(payload, expectedVersion);
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksPageDraft, data);
    },
  });
}

export function usePublishHowItWorksPageDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.publishHowItWorksPageDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksPageDraft, data);
      queryClient.invalidateQueries({ queryKey: HERO_KEYS.howItWorksPage });
    },
  });
}

export function useResetHowItWorksPageDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetHowItWorksPageDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksPageDraft, data);
    },
  });
}

export function useResetHowItWorksPageToDefaults() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetHowItWorksPageToDefaults();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.howItWorksPageDraft, data);
    },
  });
}

/**
 * Fetch the shop hero image content.
 */
export function useShopHeroContent(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.shop,
    queryFn: async () => {
      const res = await heroService.getShopHero();
      return res?.data || null;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

/**
 * Admin mutation: save shop hero image data.
 * Invalidates the shop hero cache.
 */
export function useUpdateShopHero() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: HERO_KEYS.shop });
    queryClient.invalidateQueries({ queryKey: HERO_KEYS.all });
  };

  return useMutation({
    mutationFn: async (payload) => {
      const res = await heroService.updateShopHero(payload);
      return res?.data || res;
    },
    onSettled: invalidate,
  });
}

export function useShopHeroDraft(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.shopDraft,
    queryFn: async () => {
      const res = await heroService.getShopHeroDraft();
      return res?.data || null;
    },
    enabled,
    staleTime: 30 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useSaveShopHeroDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, expectedVersion }) => {
      const res = await heroService.saveShopHeroDraft(payload, expectedVersion);
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.shopDraft, data);
    },
  });
}

export function usePublishShopHeroDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.publishShopHeroDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.shopDraft, data);
      queryClient.invalidateQueries({ queryKey: HERO_KEYS.shop });
    },
  });
}

export function useResetShopHeroDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetShopHeroDraft();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.shopDraft, data);
    },
  });
}

export function useResetShopHeroToDefaults() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await heroService.resetShopHeroToDefaults();
      return res?.data || res;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(HERO_KEYS.shopDraft, data);
    },
  });
}

/**
 * Fetch the announcement banner content.
 */
export function useAnnouncementBanner(enabled = true) {
  return useQuery({
    queryKey: HERO_KEYS.announcement,
    queryFn: async () => {
      const res = await heroService.getAnnouncementBanner();
      return res?.data || DEFAULT_ANNOUNCEMENT_BANNER;
    },
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

/**
 * Admin mutation: save announcement banner data.
 * Invalidates the announcement banner cache.
 */
export function useUpdateAnnouncementBanner() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: HERO_KEYS.announcement });
    queryClient.invalidateQueries({ queryKey: HERO_KEYS.all });
  };

  return useMutation({
    mutationFn: async (payload) => {
      const res = await heroService.updateAnnouncementBanner(payload);
      return res?.data || res;
    },
    onSettled: invalidate,
  });
}

/**
 * Admin mutation: upload a new hero image (works for both Homepage & Shop Hero).
 * Returns { url, publicId }.
 */
export function useUploadHeroImage() {
  return useMutation({
    mutationFn: async (file) => {
      const res = await heroService.uploadHeroImage(file);
      return res?.data || res;
    },
  });
}

export { DEFAULT_HERO, DEFAULT_SHOP_HERO, DEFAULT_ANNOUNCEMENT_BANNER };

