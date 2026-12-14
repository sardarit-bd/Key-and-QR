import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanOcrQuoteText,
  extractQuoteTextWithOcrFallback,
  clearOcrCacheForTests,
} from './quoteOcr.utils.js';

describe('quoteOcr.utils', () => {
  beforeEach(() => {
    clearOcrCacheForTests();
  });

  it('prioritizes structured quote.text without invoking OCR', async () => {
    let ocrCalled = false;
    const res = await extractQuoteTextWithOcrFallback(
      {
        text: 'Structured quote wins.',
        author: 'Rumi',
        category: 'inspiration',
        renderedImages: { mobile: { url: 'https://cdn/q1.webp' } },
      },
      {
        categoryLabel: 'Inspiration',
        recognizeFn: async () => {
          ocrCalled = true;
          return 'Should not run';
        },
      }
    );
    assert.equal(res, 'Structured quote wins.');
    assert.equal(ocrCalled, false);
  });

  it('prioritizes structured editorData text elements without invoking OCR', async () => {
    let ocrCalled = false;
    const res = await extractQuoteTextWithOcrFallback(
      {
        text: '',
        author: 'Walt Whitman',
        category: 'inspiration',
        editorData: {
          desktop: {
            elements: [
              { type: 'text', text: 'Keep your face always toward the sunshine.' },
              { type: 'text', text: 'Walt Whitman' },
            ],
          },
        },
        renderedImages: { mobile: { url: 'https://cdn/q2.webp' } },
      },
      {
        categoryLabel: 'Inspiration',
        recognizeFn: async () => {
          ocrCalled = true;
          return 'Should not run';
        },
      }
    );
    assert.equal(res, 'Keep your face always toward the sunshine.');
    assert.equal(ocrCalled, false);
  });

  it('falls back to OCR for flattened artwork and excludes category and author', async () => {
    const res = await extractQuoteTextWithOcrFallback(
      {
        text: '',
        author: 'Walt Whitman',
        category: 'inspiration',
        renderedImages: { mobile: { url: 'https://cdn/whitman.webp' } },
      },
      {
        categoryLabel: 'Inspiration',
        recognizeFn: async () =>
          'Inspiration\n\nKeep your face always toward the sunshine,\nand shadows will fall behind you.\n\n— Walt Whitman\nMyInspireTag',
      }
    );
    assert.equal(
      res,
      'Keep your face always toward the sunshine, and shadows will fall behind you.'
    );
  });

  it('handles multiline quotes and preserves punctuation cleanly', () => {
    const cleaned = cleanOcrQuoteText(
      '"Small steps every day\nlead to big results!"\n- Jane Doe',
      { author: 'Jane Doe', category: 'motivation' },
      'Motivation'
    );
    assert.equal(cleaned, 'Small steps every day lead to big results!');
  });

  it('returns empty string for empty or unreadable OCR output', async () => {
    const res = await extractQuoteTextWithOcrFallback(
      {
        text: '',
        author: 'Walt Whitman',
        category: 'inspiration',
        renderedImages: { mobile: { url: 'https://cdn/blank.webp' } },
      },
      {
        categoryLabel: 'Inspiration',
        recognizeFn: async () => '  . , ! \n Inspiration \n Walt Whitman ',
      }
    );
    assert.equal(res, '');
  });

  it('propagates OCR errors cleanly without caching failures', async () => {
    await assert.rejects(
      () =>
        extractQuoteTextWithOcrFallback(
          {
            text: '',
            renderedImages: { mobile: { url: 'https://cdn/err.webp' } },
          },
          {
            recognizeFn: async () => {
              throw new Error('CORS image load failed');
            },
          }
        ),
      /CORS image load failed/
    );
  });

  it('prevents duplicate concurrent OCR requests and reuses cached extraction', async () => {
    let callCount = 0;
    const recognizeFn = async () => {
      callCount += 1;
      await new Promise((r) => setTimeout(r, 15));
      return 'Patience is bitter, but its fruit is sweet.';
    };

    const quote = {
      text: '',
      renderedImages: { desktop: { url: 'https://cdn/cached.webp' } },
    };

    const [a, b] = await Promise.all([
      extractQuoteTextWithOcrFallback(quote, { recognizeFn }),
      extractQuoteTextWithOcrFallback(quote, { recognizeFn }),
    ]);
    assert.equal(a, 'Patience is bitter, but its fruit is sweet.');
    assert.equal(b, 'Patience is bitter, but its fruit is sweet.');
    assert.equal(callCount, 1);

    // Subsequent call reuses cache
    const c = await extractQuoteTextWithOcrFallback(quote, { recognizeFn });
    assert.equal(c, 'Patience is bitter, but its fruit is sweet.');
    assert.equal(callCount, 1);
  });
});
