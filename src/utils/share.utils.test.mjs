import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuoteImageFilename,
  getBestShareArtwork,
  shareQuoteImageFile,
} from './share.utils.js';

describe('share.utils', () => {
  it('builds meaningful filenames preserving original MIME extension without watermark', () => {
    assert.equal(
      buildQuoteImageFilename({ text: 'Keep your face toward the sunshine!' }, 'image/png'),
      'quote-keep-your-face-toward-the-sunshine.png'
    );
    assert.equal(
      buildQuoteImageFilename({ category: 'inspiration' }, 'image/jpeg'),
      'quote-inspiration.jpg'
    );
    assert.equal(
      buildQuoteImageFilename({}, 'image/webp', 'https://cdn/x.webp'),
      'quote-inspiration.webp'
    );
  });

  it('selects best available desktop or mobile rendered artwork', () => {
    assert.equal(
      getBestShareArtwork({
        renderedImages: {
          desktop: { url: 'https://cdn/d.webp' },
          mobile: { url: 'https://cdn/m.webp' },
        },
      }),
      'https://cdn/d.webp'
    );
    assert.equal(
      getBestShareArtwork({
        renderedImages: { mobile: { url: 'https://cdn/m-only.webp' } },
      }),
      'https://cdn/m-only.webp'
    );
  });

  it('returns unsupported gracefully when Web Share API is unavailable', async () => {
    const res = await shareQuoteImageFile('https://cdn/m.webp', { text: 'Test' });
    assert.deepEqual(res, { shared: false, unsupported: true });
  });
});
