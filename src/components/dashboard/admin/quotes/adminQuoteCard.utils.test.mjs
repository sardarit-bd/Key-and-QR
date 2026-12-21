import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveAdminQuoteTitle,
  resolveAdminQuoteCardData,
  resolveQuoteDetailsModalData,
} from './adminQuoteCard.utils.js';

test('resolveAdminQuoteTitle prioritizes structured quote.text', () => {
  const res = resolveAdminQuoteTitle(
    { text: 'Stay hungry, stay foolish.', category: 'motivation' },
    'Motivation'
  );
  assert.equal(res.title, 'Stay hungry, stay foolish.');
  assert.equal(res.isFallback, false);
});

test('resolveAdminQuoteTitle extracts text from editorData when quote.text is missing or Untitled Quote', () => {
  const res = resolveAdminQuoteTitle(
    {
      text: 'Untitled Quote',
      editorData: {
        desktop: {
          elements: [
            { type: 'text', textData: { content: 'Small steps every day lead to big results.' } },
          ],
        },
      },
    },
    'Growth'
  );
  assert.equal(res.title, 'Small steps every day lead to big results.');
  assert.equal(res.isFallback, false);
});

test('resolveAdminQuoteTitle never returns generic "Image Quote" for image-only quotes', () => {
  const withCat = resolveAdminQuoteTitle(
    { text: 'Image Quote', renderedImages: { desktop: { url: 'https://cdn.example.com/q1.png' } } },
    'Gratitude'
  );
  assert.equal(withCat.title, 'Gratitude Quote');
  assert.equal(withCat.isFallback, true);
  assert.notEqual(withCat.title, 'Image Quote');

  const noCat = resolveAdminQuoteTitle({ text: '' }, '');
  assert.equal(noCat.title, 'Visual Quote');
  assert.equal(noCat.isFallback, true);
});

test('resolveAdminQuoteCardData resolves playable audio when attached and hides player when absent', () => {
  const withAudio = resolveAdminQuoteCardData(
    {
      text: 'Peace begins with a smile.',
      author: 'Mother Teresa',
      renderedImages: { desktop: { url: 'https://cdn.example.com/peace.png', width: 1200, height: 800 } },
      editorData: {
        desktop: {
          elements: [
            {
              type: 'audio',
              audioData: {
                source: 'https://cdn.example.com/ambient.mp3',
                title: 'Calm Piano',
              },
            },
          ],
        },
      },
    },
    'Peace'
  );

  assert.equal(withAudio.hasArtwork, true);
  assert.equal(withAudio.artworkUrl, 'https://cdn.example.com/peace.png');
  assert.equal(withAudio.authorName, 'Mother Teresa');
  assert.equal(withAudio.hasPlayableAudio, true);
  assert.equal(withAudio.audioUrl, 'https://cdn.example.com/ambient.mp3');
  assert.equal(withAudio.audioTitle, 'Calm Piano');

  const withoutAudio = resolveAdminQuoteCardData({ text: 'Keep going.' }, 'Motivation');
  assert.equal(withoutAudio.hasPlayableAudio, false);
  assert.equal(withoutAudio.audioUrl, null);
});

test('resolveQuoteDetailsModalData handles all 8 artwork & separate text scenarios', () => {
  // 1. Desktop artwork only
  const s1 = resolveQuoteDetailsModalData({
    renderedImages: { desktop: { url: 'https://cdn.example.com/desktop.png' } },
  });
  assert.equal(s1.desktopUrl, 'https://cdn.example.com/desktop.png');
  assert.equal(s1.mobileUrl, null);
  assert.equal(s1.hasBothVersions, false);
  assert.equal(s1.defaultMode, 'desktop');

  // 2. Mobile artwork only
  const s2 = resolveQuoteDetailsModalData({
    renderedImages: { mobile: { url: 'https://cdn.example.com/mobile.png' } },
  });
  assert.equal(s2.desktopUrl, null);
  assert.equal(s2.mobileUrl, 'https://cdn.example.com/mobile.png');
  assert.equal(s2.hasBothVersions, false);
  assert.equal(s2.defaultMode, 'mobile');

  // 3. Both Desktop and Mobile artworks
  const s3 = resolveQuoteDetailsModalData({
    renderedImages: {
      desktop: { url: 'https://cdn.example.com/desktop.png' },
      mobile: { url: 'https://cdn.example.com/mobile.png' },
    },
  });
  assert.equal(s3.hasBothVersions, true);
  assert.equal(s3.defaultMode, 'desktop');

  // 4. Legacy image only
  const s4 = resolveQuoteDetailsModalData({
    image: { url: 'https://cdn.example.com/legacy.jpg', public_id: 'legacy_1' },
  });
  assert.equal(s4.legacyUrl, 'https://cdn.example.com/legacy.jpg');
  assert.equal(s4.hasBothVersions, false);
  assert.equal(s4.defaultMode, 'legacy');

  // 5. Separate quote text and author available
  const s5 = resolveQuoteDetailsModalData({
    text: 'Act as if what you do makes a difference.',
    author: 'William James',
  });
  assert.equal(s5.separateQuoteText, 'Act as if what you do makes a difference.');
  assert.equal(s5.authorName, 'William James');

  // 6. Artwork with embedded text but no separate quote text (or generic "Image Quote")
  const s6 = resolveQuoteDetailsModalData({
    text: 'Image Quote',
    renderedImages: { desktop: { url: 'https://cdn.example.com/embedded.png' } },
  });
  assert.equal(s6.separateQuoteText, '');
  assert.equal(s6.defaultMode, 'desktop');

  // 7. Artwork and separate quote text both available
  const s7 = resolveQuoteDetailsModalData({
    text: 'Be the change.',
    author: 'Mahatma Gandhi',
    renderedImages: { desktop: { url: 'https://cdn.example.com/both.png' } },
  });
  assert.equal(s7.desktopUrl, 'https://cdn.example.com/both.png');
  assert.equal(s7.separateQuoteText, 'Be the change.');
  assert.equal(s7.authorName, 'Mahatma Gandhi');

  // 8. No artwork and no separate quote text
  const s8 = resolveQuoteDetailsModalData({});
  assert.equal(s8.defaultMode, 'none');
  assert.equal(s8.separateQuoteText, '');
  assert.equal(s8.authorName, '');
});
