import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveShopBannerConfig,
  resolveShopBannerMedia,
  resolveShopBannerVideoAttrs,
} from './shopBanner.utils.js';

test('resolveShopBannerConfig preserves legacy imageUrl and safe defaults', () => {
  const res = resolveShopBannerConfig({
    imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/shop.jpg',
  });
  assert.equal(res.enabled, true);
  assert.equal(res.mediaType, 'image');
  assert.equal(res.desktopMedia.url, 'https://res.cloudinary.com/demo/image/upload/v1/shop.jpg');
  assert.equal(res.headline, '');
  assert.equal(res.cta.enabled, false);
  assert.equal(res.layout.heightDesktop, 240);
  assert.equal(res.layout.heightMobile, 208);
});

test('resolveShopBannerMedia selects mobileMedia on mobile and falls back to desktopMedia', () => {
  const cfg = {
    mediaType: 'image',
    desktopMedia: { url: 'https://example.com/desktop.jpg', objectFit: 'cover', objectPosition: 'center' },
    mobileMedia: { url: 'https://example.com/mobile.jpg', objectFit: 'contain', objectPosition: 'top' },
  };
  assert.equal(resolveShopBannerMedia(cfg, false).url, 'https://example.com/desktop.jpg');
  assert.equal(resolveShopBannerMedia(cfg, true).url, 'https://example.com/mobile.jpg');
  assert.equal(resolveShopBannerMedia(cfg, true).objectFit, 'contain');

  const noMobile = { mediaType: 'image', desktopMedia: { url: 'https://example.com/desktop.jpg' } };
  assert.equal(resolveShopBannerMedia(noMobile, true).url, 'https://example.com/desktop.jpg');
});

test('resolveShopBannerMedia and resolveShopBannerVideoAttrs handle video mode safely', () => {
  const cfg = {
    mediaType: 'video',
    videoUrl: 'https://res.cloudinary.com/demo/video/upload/v1/shop.mp4',
    posterUrl: 'https://res.cloudinary.com/demo/image/upload/v1/poster.jpg',
    videoPlayback: { autoplay: true, muted: false, loop: true, controls: false },
  };
  const media = resolveShopBannerMedia(cfg, false);
  assert.equal(media.isVideo, true);
  assert.equal(media.url, 'https://res.cloudinary.com/demo/video/upload/v1/shop.mp4');
  assert.equal(media.posterUrl, 'https://res.cloudinary.com/demo/image/upload/v1/poster.jpg');

  const attrs = resolveShopBannerVideoAttrs(cfg.videoPlayback);
  assert.equal(attrs.autoPlay, true);
  assert.equal(attrs.muted, true);
  assert.equal(attrs.playsInline, true);

  const reduced = resolveShopBannerVideoAttrs(cfg.videoPlayback, { prefersReducedMotion: true });
  assert.equal(reduced.autoPlay, false);
});
