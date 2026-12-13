/**
 * Centralized quote artwork, orientation, audio, and author utilities.
 * Shared across User Dashboard cards and detail modals.
 */

export function detectImageOrientation(width, height) {
  const w = Number(width);
  const h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return null;
  }
  return h > w ? 'portrait' : 'landscape';
}

function resolveLegacyImageUrl(quote) {
  if (!quote || typeof quote !== 'object') return null;

  if (typeof quote.imageUrl === 'string' && quote.imageUrl.trim()) {
    return quote.imageUrl.trim();
  }
  if (typeof quote.image?.url === 'string' && quote.image.url.trim()) {
    return quote.image.url.trim();
  }
  if (
    typeof quote.image === 'string' &&
    quote.image.trim() &&
    (quote.image.trim().startsWith('http') || quote.image.trim().startsWith('/'))
  ) {
    return quote.image.trim();
  }
  return null;
}

/**
 * Resolves responsive mobile/desktop rendered artwork URLs, metadata,
 * legacy image fallback, and known orientation from a quote payload.
 */
export function resolveQuoteArtwork(quote) {
  if (!quote || typeof quote !== 'object') {
    return {
      mobileMeta: null,
      desktopMeta: null,
      mobileArtwork: null,
      desktopArtwork: null,
      legacyImage: null,
      mobileSrc: null,
      desktopSrc: null,
      hasRenderedArtwork: false,
      knownOrientation: null,
    };
  }

  const rendered = quote.renderedImages || quote.quote?.renderedImages || null;
  const mobileMeta = rendered?.mobile || null;
  const desktopMeta = rendered?.desktop || null;
  const mobileArtwork =
    typeof mobileMeta?.url === 'string' && mobileMeta.url.trim()
      ? mobileMeta.url.trim()
      : null;
  const desktopArtwork =
    typeof desktopMeta?.url === 'string' && desktopMeta.url.trim()
      ? desktopMeta.url.trim()
      : null;
  const legacyImage = resolveLegacyImageUrl(quote);

  const hasRenderedArtwork = Boolean(desktopArtwork || mobileArtwork);
  const mobileSrc = mobileArtwork || desktopArtwork || legacyImage;
  const desktopSrc = desktopArtwork || mobileArtwork || legacyImage;

  const primaryMeta = desktopArtwork ? desktopMeta : mobileMeta;
  const knownOrientation = detectImageOrientation(
    primaryMeta?.width,
    primaryMeta?.height
  );

  return {
    mobileMeta,
    desktopMeta,
    mobileArtwork,
    desktopArtwork,
    legacyImage,
    mobileSrc,
    desktopSrc,
    hasRenderedArtwork,
    knownOrientation,
  };
}

/**
 * Returns a clean display author or empty string when author is missing,
 * "Unknown", invalid, or duplicates the category label.
 */
export function resolveQuoteDisplayAuthor(quote, categoryLabel = '') {
  const rawAuthor = typeof quote?.author === 'string' ? quote.author.trim() : '';
  if (!rawAuthor) return '';

  const lower = rawAuthor.toLowerCase();
  if (
    lower === 'unknown' ||
    lower === 'undefined' ||
    lower === 'null' ||
    (typeof quote?.category === 'string' && lower === quote.category.toLowerCase()) ||
    (categoryLabel && lower === categoryLabel.toLowerCase())
  ) {
    return '';
  }

  return rawAuthor;
}

/**
 * Extracts an optional audio track object ({ source, loop, ... }) from a quote payload.
 */
export function resolveQuoteAudioTrack(quote) {
  if (!quote || typeof quote !== 'object') return null;

  const ed = quote.editorData || quote.quote?.editorData;
  const rawAudio =
    quote.audioTrack ||
    quote.backgroundMusic ||
    ed?.desktop?.elements?.find((e) => e.type === 'audio' && e.audioData?.source)?.audioData ||
    ed?.mobile?.elements?.find((e) => e.type === 'audio' && e.audioData?.source)?.audioData ||
    ed?.desktop?.audio ||
    ed?.mobile?.audio ||
    quote.music ||
    quote.audio ||
    quote.audioUrl ||
    quote.musicUrl ||
    null;

  if (!rawAudio) return null;
  if (typeof rawAudio === 'string') return { source: rawAudio, loop: true };
  if (rawAudio?.source) return rawAudio;
  if (rawAudio?.url) return { ...rawAudio, source: rawAudio.url };
  return null;
}

/**
 * Returns a clean fallback display title for a quote without string duplication.
 */
export function getDisplayTitle(quote, categoryLabel = '') {
  if (quote?.title?.trim()) return quote.title.trim();
  if (quote?.text?.trim()) return quote.text.trim();
  if (quote?.description?.trim()) return quote.description.trim();
  const cat = (categoryLabel || '').trim();
  if (!cat) return 'Visual Quote';
  if (/inspiration/i.test(cat)) return 'Inspirational Quote';
  return `${cat} Quote`;
}
