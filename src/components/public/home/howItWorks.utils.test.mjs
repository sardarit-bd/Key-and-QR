import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HOW_IT_WORKS_CONFIG,
  resolveHowItWorksConfig,
  resolveHowItWorksVideoAttrs,
} from './howItWorks.utils.js';

test('resolveHowItWorksConfig falls back to legacy 4-step defaults when config is missing or null', () => {
  const res = resolveHowItWorksConfig(null);
  assert.equal(res.enabled, true);
  assert.equal(res.mode, 'steps');
  assert.equal(res.heading, DEFAULT_HOW_IT_WORKS_CONFIG.heading);
  assert.equal(res.subheading, DEFAULT_HOW_IT_WORKS_CONFIG.subheading);
  assert.equal(res.steps.length, 4);
  assert.deepEqual(
    res.steps.map((s) => s.title),
    ['Scan', 'Discover', 'Save', 'Inspire']
  );
});

test('resolveHowItWorksConfig filters disabled steps and sorts by order', () => {
  const res = resolveHowItWorksConfig({
    enabled: true,
    mode: 'steps',
    heading: 'Custom Heading',
    subheading: 'Custom Subheading',
    steps: [
      { title: 'Third', description: 'D3', icon: 'Heart', order: 3, enabled: true },
      { title: 'Hidden', description: 'D0', icon: 'Star', order: 1, enabled: false },
      { title: 'First', description: 'D1', icon: 'ScanLine', imageUrl: 'https://example.com/1.png', order: 1, enabled: true },
      { title: 'Second', description: 'D2', icon: 'Sun', order: 2, enabled: true },
    ],
  });

  assert.equal(res.heading, 'Custom Heading');
  assert.equal(res.subheading, 'Custom Subheading');
  assert.deepEqual(
    res.steps.map((s) => s.title),
    ['First', 'Second', 'Third']
  );
  assert.equal(res.steps[0].imageUrl, 'https://example.com/1.png');
});

test('resolveHowItWorksConfig supports video mode and rejects invalid mode values', () => {
  const videoRes = resolveHowItWorksConfig({
    mode: 'video',
    video: {
      url: 'https://res.cloudinary.com/demo/video/upload/v1/demo.mp4',
      posterUrl: 'https://res.cloudinary.com/demo/image/upload/v1/poster.jpg',
      autoplay: true,
      muted: false,
      loop: false,
      controls: true,
    },
  });
  assert.equal(videoRes.mode, 'video');
  assert.equal(videoRes.video.url, 'https://res.cloudinary.com/demo/video/upload/v1/demo.mp4');
  assert.equal(videoRes.video.posterUrl, 'https://res.cloudinary.com/demo/image/upload/v1/poster.jpg');

  const invalidMode = resolveHowItWorksConfig({ mode: 'carousel' });
  assert.equal(invalidMode.mode, 'steps');
});

test('resolveHowItWorksVideoAttrs enforces muted when autoplay is enabled and disables autoplay on reduced motion or preview', () => {
  const normal = resolveHowItWorksVideoAttrs({ autoplay: true, muted: false, loop: true, controls: true });
  assert.equal(normal.autoPlay, true);
  assert.equal(normal.muted, true);
  assert.equal(normal.playsInline, true);
  assert.equal(normal.preload, 'metadata');

  const reduced = resolveHowItWorksVideoAttrs(
    { autoplay: true, muted: false, loop: true, controls: true },
    { prefersReducedMotion: true }
  );
  assert.equal(reduced.autoPlay, false);
  assert.equal(reduced.muted, false);

  const preview = resolveHowItWorksVideoAttrs(
    { autoplay: true, muted: false, loop: true, controls: true },
    { isPreview: true }
  );
  assert.equal(preview.autoPlay, false);
});
