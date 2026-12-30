import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HOW_IT_WORKS_PAGE_CONFIG,
  resolveHowItWorksPageConfig,
} from './howItWorksPage.utils.js';

test('resolveHowItWorksPageConfig restores original 3-step /how-it-works defaults when config is missing', () => {
  const res = resolveHowItWorksPageConfig(null);
  assert.equal(res.heading, 'How It Works');
  assert.equal(res.subheading, 'Three simple steps to carry inspiration with you, always.');
  assert.equal(res.colors.pageBg, '#F8F6F2');
  assert.equal(res.cta.label, 'Explore Our Collection');
  assert.equal(res.cta.href, '/shop');
  assert.equal(res.steps.length, 3);
  assert.deepEqual(
    res.steps.map((s) => s.imageUrl),
    ['/how-it-works/shell.webp', '/how-it-works/message2.webp', '/how-it-works/scan.webp']
  );
});

test('resolveHowItWorksPageConfig filters disabled steps, sorts by order, and clamps layout/colors safely', () => {
  const res = resolveHowItWorksPageConfig({
    heading: 'Custom Page Heading',
    steps: [
      { title: 'Second', order: 2, enabled: true },
      { title: 'Hidden', order: 1, enabled: false },
      { title: 'First', order: 1, enabled: true, imageUrl: 'https://example.com/step1.webp' },
    ],
    layout: { maxWidth: 9999, stepGap: 2 },
    colors: { pageBg: 'invalid-color', ctaBg: '#123456' },
  });

  assert.equal(res.heading, 'Custom Page Heading');
  assert.deepEqual(
    res.steps.map((s) => s.title),
    ['First', 'Second']
  );
  assert.equal(res.layout.maxWidth, 1800);
  assert.equal(res.layout.stepGap, 12);
  assert.equal(res.colors.pageBg, DEFAULT_HOW_IT_WORKS_PAGE_CONFIG.colors.pageBg);
  assert.equal(res.colors.ctaBg, '#123456');
});
