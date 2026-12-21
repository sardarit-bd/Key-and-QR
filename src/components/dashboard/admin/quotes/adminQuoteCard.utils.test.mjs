import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveAdminQuoteTitle,
  resolveAdminQuoteCardData,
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
