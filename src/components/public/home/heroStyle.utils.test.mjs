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


import { resolveHeroPosition } from './heroStyle.utils.js';

test('Phase C3.2: Button borderWidth and borderStyle resolve independently with safe defaults and clamping', () => {
  const defaults = resolveHeroButtons({});
  assert.equal(defaults.primary.borderWidth, 1);
  assert.equal(defaults.primary.borderStyle, 'solid');
  assert.equal(defaults.secondary.borderWidth, 1);
  assert.equal(defaults.secondary.borderStyle, 'solid');

  const custom = resolveHeroButtons({
    buttons: {
      primary: { border: '#C8A06B', borderWidth: 3, borderStyle: 'dashed' },
      secondary: { border: '#111827', borderWidth: 99, borderStyle: 'invalid' },
    },
  });
  assert.equal(custom.primary.border, '#C8A06B');
  assert.equal(custom.primary.borderWidth, 3);
  assert.equal(custom.primary.borderStyle, 'dashed');
  assert.equal(custom.secondary.borderWidth, 6);
  assert.equal(custom.secondary.borderStyle, 'solid');
});

test('Phase C3.2: resolveHeroPosition falls back to legacy textAlign/verticalAlign and supports independent desktop/mobile custom offsets', () => {
  const legacy = { layout: { textAlign: 'right', verticalAlign: 'bottom' } };
  assert.deepEqual(resolveHeroPosition(legacy, false), {
    horizontal: 'right',
    vertical: 'bottom',
    offsetX: 0,
    offsetY: 0,
    edgePaddingX: 0,
    translateX: 0,
    translateY: 0,
  });

  const configured = {
    layout: {
      textAlign: 'left',
      verticalAlign: 'center',
      position: {
        desktop: { horizontal: 'custom', vertical: 'custom', offsetX: 15, offsetY: -12, edgePaddingX: 64 },
        mobile: { horizontal: 'center', vertical: 'bottom', offsetX: 25, offsetY: 10, edgePaddingX: 12 },
      },
    },
  };

  const desk = resolveHeroPosition(configured, false);
  assert.equal(desk.horizontal, 'custom');
  assert.equal(desk.vertical, 'custom');
  assert.equal(desk.translateX, 15);
  assert.equal(desk.translateY, -12);
  assert.equal(desk.edgePaddingX, 64);

  const mob = resolveHeroPosition(configured, true);
  assert.equal(mob.horizontal, 'center');
  assert.equal(mob.vertical, 'bottom');
  assert.equal(mob.translateX, 0);
  assert.equal(mob.translateY, 0);
  assert.equal(mob.edgePaddingX, 12);
});


import { resolveHeroViewport } from './heroStyle.utils.js';

test('Phase C3.3: resolveHeroViewport maps representative widths consistently to mobile, tablet, and desktop', () => {
  assert.equal(resolveHeroViewport(375), 'mobile');
  assert.equal(resolveHeroViewport(390), 'mobile');
  assert.equal(resolveHeroViewport(430), 'mobile');
  assert.equal(resolveHeroViewport(520), 'mobile');
  assert.equal(resolveHeroViewport(767), 'mobile');
  assert.equal(resolveHeroViewport(768), 'tablet');
  assert.equal(resolveHeroViewport(1023), 'tablet');
  assert.equal(resolveHeroViewport(1024), 'desktop');
  assert.equal(resolveHeroViewport(1440), 'desktop');
});


import { resolveHeroVerticalSpacing } from './heroStyle.utils.js';

test('Phase C3.4: resolveHeroVerticalSpacing returns viewport-specific top/bottom spacing and falls back to legacy paddingY', () => {
  const legacy = { spacing: { paddingYDesktop: 128, paddingYMobile: 48 } };
  assert.deepEqual(resolveHeroVerticalSpacing(legacy, 'desktop'), { top: 128, bottom: 128 });
  assert.deepEqual(resolveHeroVerticalSpacing(legacy, 'tablet'), { top: 80, bottom: 80 });
  assert.deepEqual(resolveHeroVerticalSpacing(legacy, 'mobile'), { top: 48, bottom: 48 });

  const custom = {
    spacing: {
      paddingTopDesktop: 140,
      paddingBottomDesktop: 40,
      paddingTopTablet: 90,
      paddingBottomTablet: 50,
      paddingTopMobile: 24,
      paddingBottomMobile: 16,
    },
  };
  assert.deepEqual(resolveHeroVerticalSpacing(custom, 'desktop'), { top: 140, bottom: 40 });
  assert.deepEqual(resolveHeroVerticalSpacing(custom, 'tablet'), { top: 90, bottom: 50 });
  assert.deepEqual(resolveHeroVerticalSpacing(custom, 'mobile'), { top: 24, bottom: 16 });
});
