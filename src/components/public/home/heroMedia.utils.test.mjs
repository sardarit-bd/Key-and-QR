import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HERO_FALLBACK_IMAGE,
  MAX_HERO_VIDEO_BYTES,
  resolveHeroMedia,
  resolveHeroOverlay,
  resolveHeroLayout,
  resolveHeroVisibility,
  validateHeroVideoFile,
  buildCloudinaryVideoUploadPayload,
} from './heroMedia.utils.js';

test('Legacy Hero compatibility: falls back to heroImage.url and default overlay/layout/visibility', () => {
  const legacyHero = {
    title: 'Legacy Title',
    heroImage: { url: 'https://cdn.example.com/legacy.webp', alt: 'Legacy Alt' },
  };

  const desktop = resolveHeroMedia(legacyHero, false);
  assert.equal(desktop.isVideo, false);
  assert.equal(desktop.url, 'https://cdn.example.com/legacy.webp');
  assert.equal(desktop.alt, 'Legacy Alt');

  const mobile = resolveHeroMedia(legacyHero, true);
  assert.equal(mobile.url, 'https://cdn.example.com/legacy.webp');

  assert.deepEqual(resolveHeroOverlay(legacyHero), {
    enabled: true,
    opacity: 0.85,
    color: '#FAF9F7',
  });
  assert.deepEqual(resolveHeroLayout(legacyHero), {
    textAlign: 'left',
    verticalAlign: 'center',
  });
  assert.deepEqual(resolveHeroVisibility(legacyHero), {
    showEyebrow: true,
    showSecondaryCta: true,
    showFeatures: true,
  });
});

test('Desktop and mobile media selection: mobile uses mobileMedia when set and falls back to desktopMedia when missing', () => {
  const heroWithBoth = {
    mediaType: 'video',
    desktopMedia: { url: 'https://cdn.example.com/desk.mp4', posterUrl: '/desk-poster.jpg' },
    mobileMedia: { url: 'https://cdn.example.com/mob.mp4', posterUrl: '/mob-poster.jpg' },
  };
  assert.equal(resolveHeroMedia(heroWithBoth, false).url, 'https://cdn.example.com/desk.mp4');
  assert.equal(resolveHeroMedia(heroWithBoth, true).url, 'https://cdn.example.com/mob.mp4');
  assert.equal(resolveHeroMedia(heroWithBoth, true).isVideo, true);

  const heroDesktopOnly = {
    mediaType: 'video',
    desktopMedia: { url: 'https://cdn.example.com/desk.mp4' },
    mobileMedia: { url: '' },
  };
  assert.equal(resolveHeroMedia(heroDesktopOnly, true).url, 'https://cdn.example.com/desk.mp4');
  assert.equal(resolveHeroMedia(null, false).url, DEFAULT_HERO_FALLBACK_IMAGE);
});

test('Overlay, layout, and visibility respect explicit disable/bounds', () => {
  const hero = {
    overlay: { enabled: false, opacity: 1.8, color: '#000000' },
    layout: { textAlign: 'center', verticalAlign: 'bottom' },
    visibility: { showEyebrow: false, showSecondaryCta: false, showFeatures: false },
  };

  const overlay = resolveHeroOverlay(hero);
  assert.equal(overlay.enabled, false);
  assert.equal(overlay.opacity, 1);

  assert.deepEqual(resolveHeroLayout(hero), { textAlign: 'center', verticalAlign: 'bottom' });
  assert.deepEqual(resolveHeroVisibility(hero), {
    showEyebrow: false,
    showSecondaryCta: false,
    showFeatures: false,
  });
});

test('Video validation enforces MP4/WebM and 50 MB client-side limit', () => {
  assert.equal(validateHeroVideoFile({ type: 'video/mp4', name: 'hero.mp4', size: 1024 }), null);
  assert.equal(validateHeroVideoFile({ type: 'video/webm', name: 'hero.webm', size: 1024 }), null);
  assert.ok(validateHeroVideoFile({ type: 'image/png', name: 'hero.png', size: 1024 }));
  assert.ok(
    validateHeroVideoFile({
      type: 'video/mp4',
      name: 'huge.mp4',
      size: MAX_HERO_VIDEO_BYTES + 1,
    })
  );
});

test('buildCloudinaryVideoUploadPayload matches backend signed parameters and includes upload_preset only when present', () => {
  const file = { name: 'hero.mp4' };
  const sig = {
    signature: 'sig_abc',
    timestamp: 1700000000,
    folder: 'hero/videos',
    cloudName: 'demo-cloud',
    apiKey: 'key_123',
    resourceType: 'video',
    allowed_formats: 'mp4,webm',
    overwrite: false,
    uniqueFilename: true,
    uploadPreset: 'preset_hero_video',
  };

  const { uploadUrl, fields } = buildCloudinaryVideoUploadPayload(file, sig);
  assert.equal(uploadUrl, 'https://api.cloudinary.com/v1_1/demo-cloud/video/upload');
  assert.equal(fields.signature, 'sig_abc');
  assert.equal(fields.folder, 'hero/videos');
  assert.equal(fields.allowed_formats, 'mp4,webm');
  assert.equal(fields.overwrite, 'false');
  assert.equal(fields.unique_filename, 'true');
  assert.equal(fields.upload_preset, 'preset_hero_video');
});
