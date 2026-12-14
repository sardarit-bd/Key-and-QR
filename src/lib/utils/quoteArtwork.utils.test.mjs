import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageOrientation,
  resolveQuoteArtwork,
  resolveQuoteDisplayAuthor,
  resolveQuoteAudioTrack,
  resolveCopyableQuoteText,
  getDisplayTitle,
} from './quoteArtwork.utils.js';

describe('quoteArtwork.utils', () => {
  it('resolves both mobile and desktop rendered artwork variants', () => {
    const res = resolveQuoteArtwork({
      renderedImages: {
        mobile: { url: 'https://cdn/mobile.webp', width: 375, height: 667 },
        desktop: { url: 'https://cdn/desktop.webp', width: 1200, height: 675 },
      },
    });
    assert.equal(res.mobileSrc, 'https://cdn/mobile.webp');
    assert.equal(res.desktopSrc, 'https://cdn/desktop.webp');
    assert.equal(res.hasRenderedArtwork, true);
    assert.equal(res.knownOrientation, 'landscape');
  });

  it('falls back cleanly when only mobile artwork exists', () => {
    const res = resolveQuoteArtwork({
      renderedImages: {
        mobile: { url: 'https://cdn/mobile-only.webp', width: 375, height: 667 },
      },
    });
    assert.equal(res.mobileSrc, 'https://cdn/mobile-only.webp');
    assert.equal(res.desktopSrc, 'https://cdn/mobile-only.webp');
    assert.equal(res.hasRenderedArtwork, true);
    assert.equal(res.knownOrientation, 'portrait');
  });

  it('falls back cleanly when only desktop artwork exists', () => {
    const res = resolveQuoteArtwork({
      renderedImages: {
        desktop: { url: 'https://cdn/desktop-only.webp', width: 800, height: 1200 },
      },
    });
    assert.equal(res.mobileSrc, 'https://cdn/desktop-only.webp');
    assert.equal(res.desktopSrc, 'https://cdn/desktop-only.webp');
    assert.equal(res.hasRenderedArtwork, true);
    assert.equal(res.knownOrientation, 'portrait');
  });

  it('supports legacy image.url object fallback', () => {
    const res = resolveQuoteArtwork({
      image: { url: 'https://cdn/legacy.jpg' },
    });
    assert.equal(res.hasRenderedArtwork, false);
    assert.equal(res.mobileSrc, 'https://cdn/legacy.jpg');
    assert.equal(res.desktopSrc, 'https://cdn/legacy.jpg');
    assert.equal(res.legacyImage, 'https://cdn/legacy.jpg');
  });

  it('supports legacy string image fallback', () => {
    const res = resolveQuoteArtwork({ image: '/backgrounds/quote.webp' });
    assert.equal(res.hasRenderedArtwork, false);
    assert.equal(res.desktopSrc, '/backgrounds/quote.webp');
    assert.equal(res.mobileSrc, '/backgrounds/quote.webp');
  });

  it('handles missing, null, or invalid quote data safely', () => {
    const res = resolveQuoteArtwork(null);
    assert.equal(res.desktopSrc, null);
    assert.equal(res.mobileSrc, null);
    assert.equal(res.hasRenderedArtwork, false);
    assert.equal(res.knownOrientation, null);
  });

  it('detects portrait and landscape orientation safely', () => {
    assert.equal(detectImageOrientation(375, 667), 'portrait');
    assert.equal(detectImageOrientation(1200, 675), 'landscape');
    assert.equal(detectImageOrientation(800, 800), 'landscape');
    assert.equal(detectImageOrientation(0, 600), null);
    assert.equal(detectImageOrientation(null, undefined), null);
  });

  it('resolves valid authors and hides Unknown, blank, or category-duplicate authors', () => {
    assert.equal(resolveQuoteDisplayAuthor({ author: 'Rumi' }), 'Rumi');
    assert.equal(resolveQuoteDisplayAuthor({ author: '  Maya Angelou  ' }), 'Maya Angelou');
    assert.equal(resolveQuoteDisplayAuthor({ author: 'Unknown' }), '');
    assert.equal(resolveQuoteDisplayAuthor({ author: 'UNKNOWN' }), '');
    assert.equal(resolveQuoteDisplayAuthor({ author: '   ' }), '');
    assert.equal(resolveQuoteDisplayAuthor({ author: null }), '');
    assert.equal(resolveQuoteDisplayAuthor({ author: 'Motivation', category: 'motivation' }, 'Motivation'), '');
  });

  it('extracts audio tracks from string, object, and editorData sources', () => {
    assert.deepEqual(
      resolveQuoteAudioTrack({ audioUrl: 'https://cdn/track.mp3' }),
      { source: 'https://cdn/track.mp3', loop: true }
    );
    assert.deepEqual(
      resolveQuoteAudioTrack({ audioTrack: { url: 'https://cdn/a.mp3', title: 'Calm' } }),
      { url: 'https://cdn/a.mp3', title: 'Calm', source: 'https://cdn/a.mp3' }
    );
    assert.deepEqual(
      resolveQuoteAudioTrack({
        editorData: {
          desktop: {
            elements: [{ type: 'audio', audioData: { source: 'https://cdn/ed.mp3', loop: false } }],
          },
        },
      }),
      { source: 'https://cdn/ed.mp3', loop: false }
    );
    assert.equal(resolveQuoteAudioTrack({}), null);
  });

  it('resolves getDisplayTitle fallbacks accurately', () => {
    assert.equal(getDisplayTitle({ title: '  Morning Light  ', text: 'Ignored' }, 'Faith'), 'Morning Light');
    assert.equal(getDisplayTitle({ text: 'Stay present.' }, 'Faith'), 'Stay present.');
    assert.equal(getDisplayTitle({ description: 'A quiet moment' }, 'Faith'), 'A quiet moment');
    assert.equal(getDisplayTitle({}, 'Inspiration'), 'Inspirational Quote');
    assert.equal(getDisplayTitle({}, 'Faith'), 'Faith Quote');
    assert.equal(getDisplayTitle({}, ''), 'Visual Quote');
  });

  it('extracts only actual quote text for Copy, excluding category and author', () => {
    assert.equal(
      resolveCopyableQuoteText(
        {
          text: 'Keep your face always toward the sunshine, and shadows will fall behind you.',
          author: 'Walt Whitman',
          category: 'inspiration',
        },
        'Inspiration'
      ),
      'Keep your face always toward the sunshine, and shadows will fall behind you.'
    );

    assert.equal(
      resolveCopyableQuoteText(
        {
          text: 'Inspiration Quote',
          author: 'Walt Whitman',
          category: 'inspiration',
          editorData: {
            desktop: {
              elements: [
                { type: 'text', text: 'Inspiration' },
                { type: 'text', text: 'Keep your face always toward the sunshine, and shadows will fall behind you.' },
                { type: 'text', text: '— Walt Whitman' },
              ],
            },
          },
        },
        'Inspiration'
      ),
      'Keep your face always toward the sunshine, and shadows will fall behind you.'
    );

    assert.equal(
      resolveCopyableQuoteText(
        { text: 'Inspiration Quote', author: 'Walt Whitman', category: 'inspiration' },
        'Inspiration'
      ),
      ''
    );
  });
});
