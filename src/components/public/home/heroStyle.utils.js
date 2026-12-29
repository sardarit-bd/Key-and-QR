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

export function resolveHeroButtons(hero) {
  const b = hero?.buttons || {};
  const p = b.primary || {};
  const s = b.secondary || {};

  return {
    primary: {
      bg: resolveSafeHex(p.bg, '#111827'),
      text: resolveSafeHex(p.text, '#FFFFFF'),
      border: resolveSafeHex(p.border, '#111827'),
      hoverBg: resolveSafeHex(p.hoverBg, '#1F2937'),
      hoverText: resolveSafeHex(p.hoverText, '#FFFFFF'),
    },
    secondary: {
      bg: resolveSafeHex(s.bg, '#FFFFFF00'),
      text: resolveSafeHex(s.text, '#1F2937'),
      border: resolveSafeHex(s.border, '#D1D5DB'),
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
  return {
    minHeightDesktop: clampNumber(s.minHeightDesktop, 40, 100, 80),
    minHeightMobile: clampNumber(s.minHeightMobile, 40, 100, 80),
    contentMaxWidth: clampNumber(s.contentMaxWidth, 320, 1200, 750),
    paddingYDesktop: clampNumber(s.paddingYDesktop, 16, 200, 96),
    paddingYMobile: clampNumber(s.paddingYMobile, 16, 160, 64),
    contentGap: clampNumber(s.contentGap, 8, 64, 24),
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

export function getFontFamilyCss(fontFamily) {
  if (fontFamily === 'playfair') return 'var(--font-playfair), Georgia, serif';
  if (fontFamily === 'cormorant') return 'var(--font-cormorant), Georgia, serif';
  return 'var(--font-sans), ui-sans-serif, system-ui, sans-serif';
}
