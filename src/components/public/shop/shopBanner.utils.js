// Pure deterministic resolvers for Shop Banner CMS (shared by public Shop page & Admin preview).

import {
  ALLOWED_OBJECT_POSITIONS,
  clampNumber,
  resolveEnum,
  resolveSafeHex,
} from '../home/heroStyle.utils.js';

export const DEFAULT_SHOP_BANNER_CONFIG = {
  enabled: true,
  imageUrl: '',
  publicId: '',
  mediaType: 'image',
  desktopMedia: { url: '', publicId: '', posterUrl: '', alt: '', objectFit: 'cover', objectPosition: 'center' },
  mobileMedia: { url: '', publicId: '', posterUrl: '', alt: '', objectFit: 'cover', objectPosition: 'center' },
  videoUrl: '',
  posterUrl: '',
  videoPlayback: { autoplay: false, muted: true, loop: true, controls: true },
  headline: '',
  description: '',
  cta: { enabled: false, label: '', href: '/shop' },
  overlay: { enabled: false, opacity: 0.4, color: '#000000' },
  contentAlign: 'left',
  verticalAlign: 'center',
  typography: {
    fontFamily: 'inter',
    headlineSizeDesktop: 'lg',
    headlineSizeMobile: 'md',
    headlineWeight: 'semibold',
    headlineLineHeight: 'tight',
    descriptionSizeDesktop: 'sm',
    descriptionSizeMobile: 'xs',
    descriptionLineHeight: 'relaxed',
  },
  colors: {
    sectionBg: '#2E2A24',
    headline: '#FFFFFF',
    description: '#F3F4F6',
    ctaBg: '#FFFFFF',
    ctaText: '#111827',
    ctaBorder: '#FFFFFF',
  },
  layout: {
    heightDesktop: 240,
    heightTablet: 224,
    heightMobile: 208,
    contentMaxWidth: 640,
    paddingYDesktop: 32,
    paddingYMobile: 24,
  },
};

export function resolveShopBannerConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const d = DEFAULT_SHOP_BANNER_CONFIG;

  const legacyImageUrl = typeof src.imageUrl === 'string' ? src.imageUrl.trim() : '';
  const rawDesktop = src.desktopMedia && typeof src.desktopMedia === 'object' ? src.desktopMedia : {};
  const rawMobile = src.mobileMedia && typeof src.mobileMedia === 'object' ? src.mobileMedia : {};
  const rawPlayback = src.videoPlayback && typeof src.videoPlayback === 'object' ? src.videoPlayback : {};
  const rawCta = src.cta && typeof src.cta === 'object' ? src.cta : {};
  const rawOverlay = src.overlay && typeof src.overlay === 'object' ? src.overlay : {};
  const rawTypo = src.typography && typeof src.typography === 'object' ? src.typography : {};
  const rawColors = src.colors && typeof src.colors === 'object' ? src.colors : {};
  const rawLayout = src.layout && typeof src.layout === 'object' ? src.layout : {};

  return {
    enabled: src.enabled !== undefined ? Boolean(src.enabled) : true,
    imageUrl: legacyImageUrl,
    publicId: typeof src.publicId === 'string' ? src.publicId.trim() : '',
    mediaType: src.mediaType === 'video' ? 'video' : 'image',
    desktopMedia: {
      url: (typeof rawDesktop.url === 'string' && rawDesktop.url.trim()) || legacyImageUrl,
      publicId: (typeof rawDesktop.publicId === 'string' && rawDesktop.publicId.trim()) || (src.publicId || ''),
      posterUrl: typeof rawDesktop.posterUrl === 'string' ? rawDesktop.posterUrl.trim() : '',
      alt: typeof rawDesktop.alt === 'string' ? rawDesktop.alt.trim() : '',
      objectFit: resolveEnum(rawDesktop.objectFit, ['cover', 'contain'], 'cover'),
      objectPosition: resolveEnum(rawDesktop.objectPosition, ALLOWED_OBJECT_POSITIONS, 'center'),
    },
    mobileMedia: {
      url: typeof rawMobile.url === 'string' ? rawMobile.url.trim() : '',
      publicId: typeof rawMobile.publicId === 'string' ? rawMobile.publicId.trim() : '',
      posterUrl: typeof rawMobile.posterUrl === 'string' ? rawMobile.posterUrl.trim() : '',
      alt: typeof rawMobile.alt === 'string' ? rawMobile.alt.trim() : '',
      objectFit: resolveEnum(rawMobile.objectFit, ['cover', 'contain'], 'cover'),
      objectPosition: resolveEnum(rawMobile.objectPosition, ALLOWED_OBJECT_POSITIONS, 'center'),
    },
    videoUrl: typeof src.videoUrl === 'string' ? src.videoUrl.trim() : '',
    posterUrl: typeof src.posterUrl === 'string' ? src.posterUrl.trim() : '',
    videoPlayback: {
      autoplay: Boolean(rawPlayback.autoplay),
      muted: rawPlayback.muted !== undefined ? Boolean(rawPlayback.muted) : true,
      loop: rawPlayback.loop !== undefined ? Boolean(rawPlayback.loop) : true,
      controls: rawPlayback.controls !== undefined ? Boolean(rawPlayback.controls) : true,
    },
    headline: typeof src.headline === 'string' ? src.headline.trim() : '',
    description: typeof src.description === 'string' ? src.description.trim() : '',
    cta: {
      enabled: Boolean(rawCta.enabled),
      label: typeof rawCta.label === 'string' ? rawCta.label.trim() : '',
      href: typeof rawCta.href === 'string' && rawCta.href.trim() ? rawCta.href.trim() : '/shop',
    },
    overlay: {
      enabled: Boolean(rawOverlay.enabled),
      opacity: clampNumber(rawOverlay.opacity, 0, 1, 0.4),
      color: resolveSafeHex(rawOverlay.color, '#000000'),
    },
    contentAlign: resolveEnum(src.contentAlign, ['left', 'center', 'right'], 'left'),
    verticalAlign: resolveEnum(src.verticalAlign, ['top', 'center', 'bottom'], 'center'),
    typography: {
      fontFamily: resolveEnum(rawTypo.fontFamily, ['inter', 'playfair', 'cormorant'], d.typography.fontFamily),
      headlineSizeDesktop: resolveEnum(rawTypo.headlineSizeDesktop, ['sm', 'md', 'lg', 'xl'], d.typography.headlineSizeDesktop),
      headlineSizeMobile: resolveEnum(rawTypo.headlineSizeMobile, ['xs', 'sm', 'md', 'lg'], d.typography.headlineSizeMobile),
      headlineWeight: resolveEnum(rawTypo.headlineWeight, ['normal', 'medium', 'semibold', 'bold'], d.typography.headlineWeight),
      headlineLineHeight: resolveEnum(rawTypo.headlineLineHeight, ['tight', 'snug', 'normal', 'relaxed'], d.typography.headlineLineHeight),
      descriptionSizeDesktop: resolveEnum(rawTypo.descriptionSizeDesktop, ['xs', 'sm', 'md', 'lg'], d.typography.descriptionSizeDesktop),
      descriptionSizeMobile: resolveEnum(rawTypo.descriptionSizeMobile, ['xs', 'sm', 'md'], d.typography.descriptionSizeMobile),
      descriptionLineHeight: resolveEnum(rawTypo.descriptionLineHeight, ['normal', 'relaxed', 'loose'], d.typography.descriptionLineHeight),
    },
    colors: {
      sectionBg: resolveSafeHex(rawColors.sectionBg, d.colors.sectionBg),
      headline: resolveSafeHex(rawColors.headline, d.colors.headline),
      description: resolveSafeHex(rawColors.description, d.colors.description),
      ctaBg: resolveSafeHex(rawColors.ctaBg, d.colors.ctaBg),
      ctaText: resolveSafeHex(rawColors.ctaText, d.colors.ctaText),
      ctaBorder: resolveSafeHex(rawColors.ctaBorder, d.colors.ctaBorder),
    },
    layout: {
      heightDesktop: clampNumber(rawLayout.heightDesktop, 140, 600, d.layout.heightDesktop),
      heightTablet: clampNumber(rawLayout.heightTablet, 140, 520, d.layout.heightTablet),
      heightMobile: clampNumber(rawLayout.heightMobile, 120, 480, d.layout.heightMobile),
      contentMaxWidth: clampNumber(rawLayout.contentMaxWidth, 280, 1200, d.layout.contentMaxWidth),
      paddingYDesktop: clampNumber(rawLayout.paddingYDesktop, 0, 160, d.layout.paddingYDesktop),
      paddingYMobile: clampNumber(rawLayout.paddingYMobile, 0, 120, d.layout.paddingYMobile),
    },
  };
}

export function resolveShopBannerMedia(config, isMobile = false) {
  const resolved = resolveShopBannerConfig(config);
  const desktop = resolved.desktopMedia;
  const mobile = resolved.mobileMedia;

  if (resolved.mediaType === 'video') {
    const active = isMobile && mobile.url ? mobile : desktop;
    const url = active.url || resolved.videoUrl || '';
    const posterUrl = active.posterUrl || desktop.posterUrl || resolved.posterUrl || desktop.url || resolved.imageUrl || '';
    return {
      isVideo: Boolean(url),
      url,
      posterUrl,
      alt: active.alt || desktop.alt || '',
      objectFit: active.objectFit,
      objectPosition: active.objectPosition,
    };
  }

  const active = isMobile && mobile.url ? mobile : desktop;
  const url = active.url || resolved.imageUrl || '';
  return {
    isVideo: false,
    url,
    posterUrl: '',
    alt: active.alt || desktop.alt || '',
    objectFit: active.objectFit,
    objectPosition: active.objectPosition,
  };
}

export function resolveShopBannerVideoAttrs(videoPlayback, { prefersReducedMotion = false, isPreview = false } = {}) {
  const autoPlay = Boolean(videoPlayback?.autoplay) && !prefersReducedMotion && !isPreview;
  const muted = autoPlay ? true : Boolean(videoPlayback?.muted ?? true);
  return {
    autoPlay,
    muted,
    loop: Boolean(videoPlayback?.loop ?? true),
    controls: Boolean(videoPlayback?.controls ?? true),
    playsInline: true,
    preload: 'metadata',
  };
}
