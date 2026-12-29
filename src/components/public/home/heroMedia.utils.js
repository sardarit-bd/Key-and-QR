// Pure helpers for Homepage Hero media resolution, overlay, layout, visibility,
// and Cloudinary signed video upload FormData construction.

export const DEFAULT_HERO_FALLBACK_IMAGE = '/hero/hero-bg.webp';
export const MAX_HERO_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
export const ALLOWED_HERO_VIDEO_TYPES = ['video/mp4', 'video/webm'];

export function clampOpacity(value, fallback = 0.85) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(1, Math.max(0, num));
}

/**
 * Resolve active Hero media for desktop or mobile with full backward compatibility:
 * - Mobile: mobileMedia.url -> desktopMedia.url -> legacy heroImage.url -> fallback
 * - Desktop: desktopMedia.url -> legacy heroImage.url -> fallback
 */
export function resolveHeroMedia(hero, isMobile = false) {
  const mediaType = hero?.mediaType === 'video' ? 'video' : 'image';
  const legacyUrl = hero?.heroImage?.url || '';
  const legacyAlt =
    hero?.heroImage?.alt ||
    'Luxury QR keychain memory charm - Elegant shell design with pearl finish';

  const desktop = hero?.desktopMedia || {};
  const mobile = hero?.mobileMedia || {};

  const primary = isMobile && mobile?.url ? mobile : desktop;
  const resolvedUrl = primary?.url || desktop?.url || legacyUrl || DEFAULT_HERO_FALLBACK_IMAGE;
  const posterUrl =
    primary?.posterUrl || desktop?.posterUrl || legacyUrl || DEFAULT_HERO_FALLBACK_IMAGE;
  const alt = primary?.alt || desktop?.alt || legacyAlt;

  const isVideo =
    mediaType === 'video' &&
    Boolean(primary?.url || desktop?.url) &&
    resolvedUrl !== DEFAULT_HERO_FALLBACK_IMAGE;

  return {
    mediaType,
    isVideo,
    url: resolvedUrl,
    posterUrl,
    alt,
  };
}

export function resolveHeroOverlay(hero) {
  const overlay = hero?.overlay || {};
  return {
    enabled: overlay.enabled !== undefined ? Boolean(overlay.enabled) : true,
    opacity: clampOpacity(overlay.opacity, 0.85),
    color: typeof overlay.color === 'string' && overlay.color.trim() ? overlay.color.trim() : '#FAF9F7',
  };
}

export function resolveHeroLayout(hero) {
  const layout = hero?.layout || {};
  const textAlign = ['left', 'center', 'right'].includes(layout.textAlign)
    ? layout.textAlign
    : 'left';
  const verticalAlign = ['top', 'center', 'bottom'].includes(layout.verticalAlign)
    ? layout.verticalAlign
    : 'center';
  return { textAlign, verticalAlign };
}

export function resolveHeroVisibility(hero) {
  const visibility = hero?.visibility || {};
  return {
    showEyebrow: visibility.showEyebrow !== undefined ? Boolean(visibility.showEyebrow) : true,
    showSecondaryCta:
      visibility.showSecondaryCta !== undefined ? Boolean(visibility.showSecondaryCta) : true,
    showFeatures: visibility.showFeatures !== undefined ? Boolean(visibility.showFeatures) : true,
  };
}

/**
 * Validate a video file client-side before requesting a signature or uploading.
 */
export function validateHeroVideoFile(file, maxBytes = MAX_HERO_VIDEO_BYTES) {
  if (!file) return 'No video file selected.';
  const mime = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  const validMime = ALLOWED_HERO_VIDEO_TYPES.includes(mime);
  const validExt = name.endsWith('.mp4') || name.endsWith('.webm');
  if (!validMime && !validExt) {
    return 'Only MP4 and WebM video files are supported.';
  }
  if (typeof file.size === 'number' && file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `Video file exceeds the ${mb} MB maximum size limit.`;
  }
  return null;
}

/**
 * Build the exact Cloudinary upload FormData matching the backend's signed parameters.
 */
export function buildCloudinaryVideoUploadPayload(file, signatureData) {
  if (!signatureData?.signature || !signatureData?.cloudName || !signatureData?.apiKey) {
    throw new Error('Invalid upload signature received from server.');
  }

  const resourceType = signatureData.resourceType || 'video';
  const uploadUrl = `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/${resourceType}/upload`;

  const fields = {
    file,
    api_key: signatureData.apiKey,
    timestamp: String(signatureData.timestamp),
    signature: signatureData.signature,
    folder: signatureData.folder,
    allowed_formats:
      signatureData.allowed_formats ||
      (Array.isArray(signatureData.allowedFormats)
        ? signatureData.allowedFormats.join(',')
        : 'mp4,webm'),
    overwrite: String(signatureData.overwrite === true ? 'true' : 'false'),
    unique_filename: String(signatureData.uniqueFilename === false ? 'false' : 'true'),
  };

  if (signatureData.uploadPreset) {
    fields.upload_preset = signatureData.uploadPreset;
  }

  return { uploadUrl, fields };
}
