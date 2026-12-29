import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveHeroTypography,
  resolveHeroColors,
  resolveHeroButtons,
  resolveHeroSpacing,
  resolveHeroAnimation,
  resolveHeroMediaPresentation,
  getFontFamilyCss,
} from './heroStyle.utils.js';

test('Style resolvers return safe defaults for legacy/empty Hero objects', () => {
  assert.equal(resolveHeroTypography(null).fontFamily, 'inter');
  assert.equal(resolveHeroTypography({}).headline.sizeDesktop, 'xl');
  assert.equal(resolveHeroColors({}).sectionBg, '#FAF9F7');
  assert.equal(resolveHeroColors({}).headline, '#111827');
  assert.equal(resolveHeroButtons({}).primary.bg, '#111827');
  assert.equal(resolveHeroButtons({}).size, 'md');
  assert.equal(resolveHeroSpacing({}).minHeightDesktop, 80);
  assert.equal(resolveHeroAnimation({}).preset, 'slideUp');
  assert.deepEqual(resolveHeroMediaPresentation({}, false), {
    objectFit: 'cover',
    objectPosition: '80% center',
  });
});

test('Style resolvers clamp out-of-bounds numbers and reject invalid enums/colors', () => {
  const bad = {
    typography: { fontFamily: 'comic-sans', headline: { sizeDesktop: '99xl', weight: '999' } },
    colors: { sectionBg: 'red', headline: 'javascript:alert(1)', eyebrow: '#123456' },
    buttons: { size: 'giant', radius: 'weird', gap: 999, primary: { bg: '#ABCDEF' } },
    spacing: { minHeightDesktop: 5, minHeightMobile: 500, contentMaxWidth: 50, contentGap: -10 },
    animation: { preset: 'bounce', durationMs: 50000, staggerMs: -5 },
    desktopMedia: { objectFit: 'stretch', objectPosition: '999px 999px' },
  };

  assert.equal(resolveHeroTypography(bad).fontFamily, 'inter');
  assert.equal(resolveHeroTypography(bad).headline.sizeDesktop, 'xl');
  assert.equal(resolveHeroColors(bad).sectionBg, '#FAF9F7');
  assert.equal(resolveHeroColors(bad).headline, '#111827');
  assert.equal(resolveHeroColors(bad).eyebrow, '#123456');

  const btns = resolveHeroButtons(bad);
  assert.equal(btns.size, 'md');
  assert.equal(btns.radius, 'md');
  assert.equal(btns.gap, 48);
  assert.equal(btns.primary.bg, '#ABCDEF');

  const sp = resolveHeroSpacing(bad);
  assert.equal(sp.minHeightDesktop, 40);
  assert.equal(sp.minHeightMobile, 100);
  assert.equal(sp.contentMaxWidth, 320);
  assert.equal(sp.contentGap, 8);

  const anim = resolveHeroAnimation(bad);
  assert.equal(anim.preset, 'slideUp');
  assert.equal(anim.durationMs, 1500);
  assert.equal(anim.staggerMs, 0);

  assert.deepEqual(resolveHeroMediaPresentation(bad, false), {
    objectFit: 'cover',
    objectPosition: '80% center',
  });
});

test('Font family CSS resolver maps presets safely', () => {
  assert.match(getFontFamilyCss('playfair'), /playfair/i);
  assert.match(getFontFamilyCss('cormorant'), /cormorant/i);
  assert.match(getFontFamilyCss('inter'), /font-sans/i);
});
