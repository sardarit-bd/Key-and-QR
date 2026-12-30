// Pure deterministic style resolvers for Homepage Hero (shared by public Hero & Admin preview).
// Never emits arbitrary CSS from untrusted input — only validated hex colors, enums, and clamped numbers.

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

export const ALLOWED_OBJECT_POSITIONS = [
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'top left',
  'top right',
  'bottom left',
  'bottom right',
  '75% center',
  '80% center',
  '85% center',
  '90% center',
];

export function resolveSafeHex(value, fallback) {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

export function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function resolveEnum(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

export function resolveHeroTypography(hero) {
  const t = hero?.typography || {};
  const hl = t.headline || {};
  const desc = t.description || {};
  const eb = t.eyebrow || {};

  return {
    fontFamily: resolveEnum(t.fontFamily, ['inter', 'playfair', 'cormorant'], 'inter'),
    headline: {
      sizeDesktop: resolveEnum(hl.sizeDesktop, ['md', 'lg', 'xl', '2xl'], 'xl'),
      sizeMobile: resolveEnum(hl.sizeMobile, ['sm', 'md', 'lg', 'xl'], 'lg'),
      weight: resolveEnum(hl.weight, ['normal', 'medium', 'semibold', 'bold'], 'normal'),
      lineHeight: resolveEnum(hl.lineHeight, ['tight', 'snug', 'normal', 'relaxed'], 'tight'),
      letterSpacing: resolveEnum(hl.letterSpacing, ['tight', 'normal', 'wide'], 'tight'),
      transform: resolveEnum(hl.transform, ['none', 'uppercase', 'capitalize'], 'none'),
    },
    description: {
      sizeDesktop: resolveEnum(desc.sizeDesktop, ['sm', 'md', 'lg'], 'md'),
      sizeMobile: resolveEnum(desc.sizeMobile, ['xs', 'sm', 'md'], 'sm'),
      lineHeight: resolveEnum(desc.lineHeight, ['normal', 'relaxed', 'loose'], 'relaxed'),
    },
    eyebrow: {
      size: resolveEnum(eb.size, ['xs', 'sm'], 'xs'),
      letterSpacing: resolveEnum(eb.letterSpacing, ['normal', 'wide', 'widest'], 'widest'),
      transform: resolveEnum(eb.transform, ['none', 'uppercase', 'capitalize'], 'uppercase'),
    },
  };
}

export function resolveHeroColors(hero) {
  const c = hero?.colors || {};
  return {
    sectionBg: resolveSafeHex(c.sectionBg, '#FAF9F7'),
    eyebrow: resolveSafeHex(c.eyebrow, '#C8A06B'),
    headline: resolveSafeHex(c.headline, '#111827'),
    description: resolveSafeHex(c.description, '#4B5563'),
    featureTitle: resolveSafeHex(c.featureTitle, '#111827'),
    featureIcon: resolveSafeHex(c.featureIcon, '#000000'),
  };
}

export const ALLOWED_BORDER_STYLES = ['none', 'solid', 'dashed', 'dotted'];
export const ALLOWED_HORIZONTAL_POSITIONS = ['left', 'center', 'right', 'custom'];
export const ALLOWED_VERTICAL_POSITIONS = ['top', 'center', 'bottom', 'custom'];

export function resolveHeroButtons(hero) {
  const b = hero?.buttons || {};
  const p = b.primary || {};
  const s = b.secondary || {};

  return {
    primary: {
      bg: resolveSafeHex(p.bg, '#111827'),
      text: resolveSafeHex(p.text, '#FFFFFF'),
      border: resolveSafeHex(p.border, '#111827'),
      borderWidth: clampNumber(p.borderWidth, 0, 6, 1),
      borderStyle: resolveEnum(p.borderStyle, ALLOWED_BORDER_STYLES, 'solid'),
      hoverBg: resolveSafeHex(p.hoverBg, '#1F2937'),
      hoverText: resolveSafeHex(p.hoverText, '#FFFFFF'),
    },
    secondary: {
      bg: resolveSafeHex(s.bg, '#FFFFFF00'),
      text: resolveSafeHex(s.text, '#1F2937'),
      border: resolveSafeHex(s.border, '#D1D5DB'),
      borderWidth: clampNumber(s.borderWidth, 0, 6, 1),
      borderStyle: resolveEnum(s.borderStyle, ALLOWED_BORDER_STYLES, 'solid'),
      hoverBg: resolveSafeHex(s.hoverBg, '#FFFFFF'),
      hoverText: resolveSafeHex(s.hoverText, '#111827'),
    },
    size: resolveEnum(b.size, ['sm', 'md', 'lg'], 'md'),
    radius: resolveEnum(b.radius, ['none', 'sm', 'md', 'lg', 'full'], 'md'),
    gap: clampNumber(b.gap, 0, 48, 16),
  };
}

export function resolveHeroSpacing(hero) {
  const s = hero?.spacing || {};
  const legacyDesktopY = clampNumber(s.paddingYDesktop, 16, 200, 96);
  const legacyMobileY = clampNumber(s.paddingYMobile, 16, 160, 64);

  return {
    minHeightDesktop: clampNumber(s.minHeightDesktop, 40, 100, 80),
    minHeightMobile: clampNumber(s.minHeightMobile, 40, 100, 80),
    contentWidth: clampNumber(s.contentWidth, 40, 100, 100),
    contentMaxWidth: clampNumber(s.contentMaxWidth, 320, 1200, 750),
    paddingYDesktop: legacyDesktopY,
    paddingYMobile: legacyMobileY,
    paddingTopDesktop: clampNumber(s.paddingTopDesktop, 0, 300, legacyDesktopY),
    paddingBottomDesktop: clampNumber(s.paddingBottomDesktop, 0, 300, legacyDesktopY),
    paddingTopTablet: clampNumber(s.paddingTopTablet, 0, 300, 80),
    paddingBottomTablet: clampNumber(s.paddingBottomTablet, 0, 300, 80),
    paddingTopMobile: clampNumber(s.paddingTopMobile, 0, 300, legacyMobileY),
    paddingBottomMobile: clampNumber(s.paddingBottomMobile, 0, 300, legacyMobileY),
    contentGap: clampNumber(s.contentGap, 8, 64, 24),
  };
}

export function resolveHeroVerticalSpacing(hero, viewport = 'desktop') {
  const sp = resolveHeroSpacing(hero);
  if (viewport === 'mobile') {
    return { top: sp.paddingTopMobile, bottom: sp.paddingBottomMobile };
  }
  if (viewport === 'tablet') {
    return { top: sp.paddingTopTablet, bottom: sp.paddingBottomTablet };
  }
  return { top: sp.paddingTopDesktop, bottom: sp.paddingBottomDesktop };
}

export function resolveHeroPosition(hero, isMobile = false) {
  const layout = hero?.layout || {};
  const fallbackH = resolveEnum(layout.textAlign, ['left', 'center', 'right'], 'left');
  const fallbackV = resolveEnum(layout.verticalAlign, ['top', 'center', 'bottom'], 'center');
  const viewportKey = isMobile ? 'mobile' : 'desktop';
  const raw = layout.position?.[viewportKey] || {};

  const horizontal = resolveEnum(raw.horizontal, ALLOWED_HORIZONTAL_POSITIONS, fallbackH);
  const vertical = resolveEnum(raw.vertical, ALLOWED_VERTICAL_POSITIONS, fallbackV);
  const offsetX = clampNumber(raw.offsetX, -35, 35, 0);
  const offsetY = clampNumber(raw.offsetY, -35, 35, 0);
  const edgePaddingX = clampNumber(raw.edgePaddingX, 0, 160, 0);

  return {
    horizontal,
    vertical,
    offsetX,
    offsetY,
    edgePaddingX,
    translateX: horizontal === 'custom' ? offsetX : 0,
    translateY: vertical === 'custom' ? offsetY : 0,
  };
}

export function resolveHeroAnimation(hero) {
  const a = hero?.animation || {};
  return {
    enabled: a.enabled !== undefined ? Boolean(a.enabled) : true,
    preset: resolveEnum(a.preset, ['none', 'fade', 'slideUp', 'zoom'], 'slideUp'),
    durationMs: clampNumber(a.durationMs, 100, 1500, 650),
    staggerMs: clampNumber(a.staggerMs, 0, 300, 120),
  };
}

export function resolveHeroMediaPresentation(hero, isMobile = false) {
  const desktop = hero?.desktopMedia || {};
  const mobile = hero?.mobileMedia || {};
  const active = isMobile && mobile?.url ? mobile : desktop;
  return {
    objectFit: resolveEnum(active?.objectFit, ['cover', 'contain'], 'cover'),
    objectPosition: resolveEnum(
      active?.objectPosition,
      ALLOWED_OBJECT_POSITIONS,
      '80% center'
    ),
  };
}

export const HERO_BREAKPOINTS = {
  mobileMax: 767,
  tabletMax: 1023,
};

export function resolveHeroViewport(width) {
  const w = Number(width);
  if (!Number.isFinite(w) || w >= 1024) return 'desktop';
  if (w >= 768) return 'tablet';
  return 'mobile';
}

export function getFontFamilyCss(fontFamily) {
  if (fontFamily === 'playfair') return 'var(--font-playfair), Georgia, serif';
  if (fontFamily === 'cormorant') return 'var(--font-cormorant), Georgia, serif';
  return 'var(--font-sans), ui-sans-serif, system-ui, sans-serif';
}
