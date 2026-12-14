import {
  resolveQuoteArtwork,
  resolveCopyableQuoteText,
} from './quoteArtwork.utils.js';

let workerPromise = null;
const ocrResultCache = new Map();
const inFlightByUrl = new Map();

const NOISE_PHRASES = new Set([
  'inspiration quote',
  'inspirational quote',
  'personal message',
  'visual quote',
  'daily inspiration',
  'myinspiretag',
  'myinspiretag+',
  'myinspiretag.com',
]);

/**
 * Lazily initializes and reuses a single Tesseract.js worker so OCR is never
 * bundled in the initial dashboard payload and never re-initializes per click.
 */
async function getSharedOcrWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

/**
 * Terminates the shared OCR worker if initialized.
 */
export async function terminateOcrWorker() {
  if (!workerPromise) return;
  try {
    const worker = await workerPromise;
    await worker?.terminate?.();
  } finally {
    workerPromise = null;
  }
}

/**
 * Clears in-memory OCR cache and in-flight map (primarily for unit tests).
 */
export function clearOcrCacheForTests() {
  ocrResultCache.clear();
  inFlightByUrl.clear();
}

function normalizeForCompare(str) {
  return (str || '')
    .toLowerCase()
    .replace(/^[—–\-~•·|"'\s]+|[—–\-~•·|"'\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyAuthorLine(line, authorNorm) {
  const norm = normalizeForCompare(line);
  if (!norm) return true;
  if (authorNorm && (norm === authorNorm || norm.includes(authorNorm))) {
    return true;
  }
  // Common attribution line pattern at end of quote (e.g. "— Walt Whitman" or "- Maya Angelou")
  if (/^[—–\-~]\s*[A-Z][a-zA-Z.'-]+\s+[A-Z][a-zA-Z.'-]+$/.test(line.trim())) {
    return true;
  }
  return false;
}

function isNoisyOcrLine(line) {
  const nonSpace = line.replace(/\s+/g, '');
  if (nonSpace.length < 3) return true;
  const cleanChars = (nonSpace.match(/[a-zA-Z0-9,.;:!?'"’“-]/g) || []).length;
  if (cleanChars / nonSpace.length < 0.8) return true;

  const words = line.split(/\s+/).filter(Boolean);
  const realWords = words.filter((w) => /^[a-zA-Z'"’“][a-zA-Z,.;:!?'"’“-]*$/.test(w) && w.replace(/[^a-zA-Z]/g, '').length >= 2);
  if (realWords.length === 0) return true;
  if (words.length >= 3 && realWords.length / words.length < 0.6) return true;
  return false;
}

/**
 * Conservative cleanup of raw OCR text:
 * - Drops category badges, author attribution lines, generic titles, and OCR noise.
 * - Preserves sentence punctuation and natural quote phrasing.
 * - Returns '' if no confident quote text remains.
 */
export function cleanOcrQuoteText(rawText, quote = null, categoryLabel = '') {
  if (typeof rawText !== 'string' || !rawText.trim()) return '';

  const catSlug = normalizeForCompare(
    typeof quote?.category === 'string' ? quote.category : ''
  );
  const catLabel = normalizeForCompare(categoryLabel);
  const authorNorm = normalizeForCompare(
    typeof quote?.author === 'string' ? quote.author : ''
  );

  const rawLines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const keptLines = [];
  for (const line of rawLines) {
    // Drop pure punctuation / single-character OCR artifacts or noisy background texture
    const alphaNumCount = (line.match(/[a-zA-Z0-9]/g) || []).length;
    if (alphaNumCount < 2) continue;
    if (isNoisyOcrLine(line)) continue;

    const norm = normalizeForCompare(line);
    if (!norm) continue;
    if (NOISE_PHRASES.has(norm)) continue;
    if (catSlug && (norm === catSlug || norm === `${catSlug} quote`)) continue;
    if (catLabel && (norm === catLabel || norm === `${catLabel} quote`)) continue;
    if (isLikelyAuthorLine(line, authorNorm)) continue;

    keptLines.push(line);
  }

  if (keptLines.length === 0) return '';

  // Join wrapped lines into clean prose while preserving punctuation
  const joined = keptLines
    .join(' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/^["“”'‘’]+|["“”'‘’]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Require at least 2 words / 8 chars to avoid copying stray OCR fragments
  const wordCount = joined.split(/\s+/).filter(Boolean).length;
  if (joined.length < 8 || wordCount < 2) return '';

  return joined;
}

async function runDefaultTesseractOcr(imageUrl) {
  const worker = await getSharedOcrWorker();
  const result = await worker.recognize(imageUrl, {}, { blocks: true });
  const blocks = result?.data?.blocks;
  if (Array.isArray(blocks) && blocks.length > 0) {
    const confidentLines = [];
    for (const block of blocks) {
      for (const para of block.paragraphs || []) {
        for (const line of para.lines || []) {
          if ((line.confidence ?? 0) < 65) continue;
          const words = (line.words || [])
            .filter((w) => (w.confidence ?? 0) >= 65)
            .map((w) => (w.text || '').trim())
            .filter(Boolean);
          const text = words.length > 0 ? words.join(' ') : (line.text || '').trim();
          if (text) confidentLines.push(text);
        }
      }
    }
    if (confidentLines.length > 0) {
      return confidentLines.join('\n');
    }
  }
  return result?.data?.text || '';
}

/**
 * Resolves copyable quote text with strict priority:
 * 1. Structured quote.text
 * 2. Structured quote.editorData text elements
 * 3. Client-side OCR fallback on the flattened artwork image (cached & deduplicated)
 */
export async function extractQuoteTextWithOcrFallback(
  quote,
  { categoryLabel = '', recognizeFn = null } = {}
) {
  // Priority 1 & 2: Structured quote text (never overridden by OCR)
  const structuredText = resolveCopyableQuoteText(quote, categoryLabel);
  if (structuredText) return structuredText;

  // Priority 3: Flattened artwork image OCR
  const { desktopSrc, mobileSrc } = resolveQuoteArtwork(quote);
  const artworkUrl = desktopSrc || mobileSrc;
  if (!artworkUrl) return '';

  if (ocrResultCache.has(artworkUrl)) {
    return ocrResultCache.get(artworkUrl);
  }

  if (inFlightByUrl.has(artworkUrl)) {
    return inFlightByUrl.get(artworkUrl);
  }

  const runOcr = recognizeFn || runDefaultTesseractOcr;
  const promise = (async () => {
    try {
      const rawText = await runOcr(artworkUrl);
      const cleaned = cleanOcrQuoteText(rawText, quote, categoryLabel);
      if (cleaned) {
        ocrResultCache.set(artworkUrl, cleaned);
      }
      return cleaned;
    } finally {
      inFlightByUrl.delete(artworkUrl);
    }
  })();

  inFlightByUrl.set(artworkUrl, promise);
  return promise;
}
