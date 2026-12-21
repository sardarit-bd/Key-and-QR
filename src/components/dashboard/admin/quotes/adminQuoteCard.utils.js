import {
  resolveQuoteArtwork,
  resolveQuoteDisplayAuthor,
  resolveQuoteAudioTrack,
  resolveCopyableQuoteText,
} from '../../../../lib/utils/quoteArtwork.utils.js';

const IGNORED_TITLES = new Set([
  'image quote',
  'untitled quote',
  'untitled',
  'visual quote',
  'inspiration quote',
  'inspirational quote',
]);

function isValidImageUrl(value) {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    !trimmed.includes('res.cloudinary.com/demo/') &&
    !trimmed.startsWith('/images/quote-bg/')
  );
}

function isMeaningfulText(value) {
  if (typeof value !== 'string') return false;
  const cleaned = value.trim();
  if (!cleaned) return false;
  return !IGNORED_TITLES.has(cleaned.toLowerCase());
}

/**
 * Extracts readable quote text from structured fields and visual editorData.
 * Priority:
 * 1. Actual structured quote.text
 * 2. Text extracted from editorData elements (textData.content, text, content)
 * 3. quote.title / quote.description (if meaningful)
 */
export function resolveAdminQuoteText(quote, categoryLabel = '') {
  if (!quote || typeof quote !== 'object') return '';

  // 1. Structured quote.text
  if (isMeaningfulText(quote.text)) {
    return quote.text.trim();
  }

  // 2. Visual editorData text elements (supports textData.content as well as text/content)
  const desktopElements = quote.editorData?.desktop?.elements || quote.editorData?.elements || [];
  const mobileElements = quote.editorData?.mobile?.elements || [];
  const allElementLists = [desktopElements, mobileElements].filter(Array.isArray);

  for (const elements of allElementLists) {
    const candidates = elements
      .filter((el) => el && (el.type === 'text' || el.type === 'i-text' || el.type === 'textbox'))
      .map((el) => {
        const raw =
          (typeof el.textData?.content === 'string' && el.textData.content) ||
          (typeof el.text === 'string' && el.text) ||
          (typeof el.content === 'string' && el.content) ||
          '';
        return raw.trim();
      })
      .filter((txt) => isMeaningfulText(txt));

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.length - a.length);
      return candidates[0];
    }
  }

  // 2b. Shared copyable text helper fallback
  const copyable = resolveCopyableQuoteText(quote, categoryLabel);
  if (isMeaningfulText(copyable)) {
    return copyable;
  }

  // 3. Meaningful title or description
  if (isMeaningfulText(quote.title)) return quote.title.trim();
  if (isMeaningfulText(quote.description)) return quote.description.trim();

  return '';
}

/**
 * Resolves a clean display title for an Admin Quote card.
 * Never returns the generic "Image Quote" fallback.
 */
export function resolveAdminQuoteTitle(quote, categoryLabel = '') {
  const actualText = resolveAdminQuoteText(quote, categoryLabel);
  if (actualText) {
    return { title: actualText, isFallback: false };
  }

  const cat = (categoryLabel || '').trim();
  if (cat) {
    if (/inspiration/i.test(cat)) {
      return { title: 'Inspirational Quote', isFallback: true };
    }
    return { title: `${cat} Quote`, isFallback: true };
  }

  return { title: 'Visual Quote', isFallback: true };
}

/**
 * Resolves artwork URL, fallback background style, title, author, and audio track
 * for the Admin All Quotes card.
 */
export function resolveAdminQuoteCardData(quote, categoryLabel = '') {
  const artwork = resolveQuoteArtwork(quote);
  const desktopElements = quote?.editorData?.desktop?.elements || quote?.editorData?.elements || [];
  const mobileElements = quote?.editorData?.mobile?.elements || [];

  const desktopImageEl = desktopElements.find(
    (e) => e.type === 'image' && isValidImageUrl(e.imageData?.source?.url)
  );
  const mobileImageEl = mobileElements.find(
    (e) => e.type === 'image' && isValidImageUrl(e.imageData?.source?.url)
  );
  const visualBg = quote?.editorData?.desktop?.background || quote?.editorData?.mobile?.background;
  const visualBgImg =
    visualBg?.type === 'image' && isValidImageUrl(visualBg.source?.url)
      ? visualBg.source.url
      : null;

  const candidateUrl =
    (isValidImageUrl(artwork.desktopSrc) && artwork.desktopSrc) ||
    (isValidImageUrl(artwork.mobileSrc) && artwork.mobileSrc) ||
    desktopImageEl?.imageData?.source?.url ||
    mobileImageEl?.imageData?.source?.url ||
    visualBgImg ||
    null;

  const artworkUrl = isValidImageUrl(candidateUrl) ? candidateUrl : null;

  let fallbackBgStyle = {
    background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e293b 100%)',
  };
  if (visualBg?.type === 'solid' && visualBg.value) {
    fallbackBgStyle = { backgroundColor: visualBg.value };
  } else if (visualBg?.type === 'gradient' && visualBg.value) {
    fallbackBgStyle = { background: visualBg.value };
  }

  const { title, isFallback } = resolveAdminQuoteTitle(quote, categoryLabel);
  const authorName = resolveQuoteDisplayAuthor(quote, categoryLabel);

  const audioTrack = resolveQuoteAudioTrack(quote);
  const audioEl =
    desktopElements.find((e) => e.type === 'audio' && (e.audioData?.source || e.audioData?.musicAssetId)) ||
    mobileElements.find((e) => e.type === 'audio' && (e.audioData?.source || e.audioData?.musicAssetId)) ||
    null;

  const audioUrl = audioTrack?.source || null;
  const audioTitle =
    (typeof audioTrack?.title === 'string' && audioTrack.title.trim()) ||
    (typeof audioEl?.audioData?.title === 'string' && audioEl.audioData.title.trim()) ||
    'Attached Audio';

  return {
    artworkUrl,
    hasArtwork: Boolean(artworkUrl),
    knownOrientation: artwork.knownOrientation,
    fallbackBgStyle,
    displayTitle: title,
    isFallbackTitle: isFallback,
    authorName,
    audioUrl,
    audioTitle,
    hasPlayableAudio: Boolean(audioUrl),
  };
}

/**
 * Resolves Desktop/Mobile/Legacy artwork and strictly separate quote.text
 * for the Quote Details / View Modal.
 * Never returns generic placeholders like "Image Quote" or "Inspirational Quote".
 */
export function resolveQuoteDetailsModalData(quote, categoryLabel = '') {
  if (!quote || typeof quote !== 'object') {
    return {
      desktopUrl: null,
      mobileUrl: null,
      legacyUrl: null,
      hasBothVersions: false,
      defaultMode: 'none',
      separateQuoteText: '',
      authorName: '',
    };
  }

  const artwork = resolveQuoteArtwork(quote);
  const desktopUrl = isValidImageUrl(artwork.desktopArtwork) ? artwork.desktopArtwork : null;
  const mobileUrl = isValidImageUrl(artwork.mobileArtwork) ? artwork.mobileArtwork : null;

  const desktopElements = quote.editorData?.desktop?.elements || quote.editorData?.elements || [];
  const mobileElements = quote.editorData?.mobile?.elements || [];
  const editorImg =
    desktopElements.find((e) => e.type === 'image' && isValidImageUrl(e.imageData?.source?.url))?.imageData?.source?.url ||
    mobileElements.find((e) => e.type === 'image' && isValidImageUrl(e.imageData?.source?.url))?.imageData?.source?.url ||
    null;
  const visualBg = quote.editorData?.desktop?.background || quote.editorData?.mobile?.background;
  const visualBgImg =
    visualBg?.type === 'image' && isValidImageUrl(visualBg.source?.url)
      ? visualBg.source.url
      : null;

  const legacyCandidate =
    (isValidImageUrl(artwork.legacyImage) && artwork.legacyImage) ||
    editorImg ||
    visualBgImg ||
    null;
  const legacyUrl = !desktopUrl && !mobileUrl && isValidImageUrl(legacyCandidate) ? legacyCandidate : null;

  const hasBothVersions = Boolean(desktopUrl && mobileUrl);
  const defaultMode = desktopUrl
    ? 'desktop'
    : mobileUrl
    ? 'mobile'
    : legacyUrl
    ? 'legacy'
    : 'none';

  // Strictly separate quote.text — never invent or return generic labels
  const rawText = typeof quote.text === 'string' ? quote.text.trim() : '';
  const catLower = (categoryLabel || '').trim().toLowerCase();
  const isGenericOrCategory =
    !rawText ||
    IGNORED_TITLES.has(rawText.toLowerCase()) ||
    (catLower && (rawText.toLowerCase() === catLower || rawText.toLowerCase() === `${catLower} quote`));

  const separateQuoteText = isGenericOrCategory ? '' : rawText;
  const authorName = resolveQuoteDisplayAuthor(quote, categoryLabel);

  return {
    desktopUrl,
    mobileUrl,
    legacyUrl,
    hasBothVersions,
    defaultMode,
    separateQuoteText,
    authorName,
  };
}
