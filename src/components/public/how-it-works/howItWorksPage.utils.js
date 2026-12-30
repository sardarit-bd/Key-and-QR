// Pure deterministic resolvers & original factory defaults for the Dedicated /how-it-works Page CMS.
// Completely independent from Homepage How It Works.

import { clampNumber, resolveEnum, resolveSafeHex } from '../home/heroStyle.utils.js';

export const DEFAULT_HOW_IT_WORKS_PAGE_STEPS = [
  {
    title: 'Choose Your Shell',
    description: 'Pick the shell that feels most like you.',
    icon: 'Sparkles',
    imageUrl: '/how-it-works/shell.webp',
    bgColor: '#F2EBDD',
    iconColor: '#182235',
    order: 1,
    enabled: true,
  },
  {
    title: 'Make It Meaningful',
    description: 'Add a personal message or enjoy daily inspiration.',
    icon: 'Heart',
    imageUrl: '/how-it-works/message2.webp',
    bgColor: '#F2EBDD',
    iconColor: '#182235',
    order: 2,
    enabled: true,
  },
  {
    title: 'Scan & Discover',
    description: 'Reveal inspiration, save favorites, and reflect anytime you need it.',
    icon: 'ScanLine',
    imageUrl: '/how-it-works/scan.webp',
    bgColor: '#F2EBDD',
    iconColor: '#182235',
    order: 3,
    enabled: true,
  },
];

export const DEFAULT_HOW_IT_WORKS_PAGE_CONFIG = {
  enabled: true,
  eyebrow: '',
  heading: 'How It Works',
  subheading: 'Three simple steps to carry inspiration with you, always.',
  cta: {
    enabled: true,
    label: 'Explore Our Collection',
    href: '/shop',
  },
  steps: DEFAULT_HOW_IT_WORKS_PAGE_STEPS,
  layout: {
    maxWidth: 1600,
    paddingYDesktop: 48,
    paddingYMobile: 48,
    stepGap: 48,
    showConnectors: true,
    showHeartDivider: true,
    imageSizeDesktop: 320,
    imageSizeMobile: 240,
  },
  typography: {
    fontFamily: 'inter',
    headingSizeDesktop: 'xl',
    headingSizeMobile: 'lg',
    headingWeight: 'normal',
  },
  colors: {
    pageBg: '#F8F6F2',
    heading: '#182235',
    subheading: '#737373',
    stepNumberBg: '#F2EBDD',
    stepNumberText: '#1D2433',
    stepTitle: '#182235',
    stepDescription: '#6D6D6D',
    divider: '#ECE6DA',
    accent: '#C9A86A',
    ctaBg: '#0D1B33',
    ctaText: '#FFFFFF',
  },
};

export function resolveHowItWorksPageConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const d = DEFAULT_HOW_IT_WORKS_PAGE_CONFIG;

  const rawSteps =
    Array.isArray(src.steps) && src.steps.length > 0 ? src.steps : DEFAULT_HOW_IT_WORKS_PAGE_STEPS;

  const steps = rawSteps
    .filter((s) => s && s.enabled !== false)
    .map((s, idx) => ({
      id: s._id || `${idx + 1}-${s.title || 'step'}`,
      title: typeof s.title === 'string' ? s.title.trim() : '',
      description: typeof s.description === 'string' ? s.description.trim() : '',
      icon: typeof s.icon === 'string' && s.icon.trim() ? s.icon.trim() : 'Sparkles',
      imageUrl: typeof s.imageUrl === 'string' ? s.imageUrl.trim() : '',
      bgColor: resolveSafeHex(s.bgColor, '#F2EBDD'),
      iconColor: resolveSafeHex(s.iconColor, '#182235'),
      order: Number.isFinite(Number(s.order)) ? Number(s.order) : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);

  const l = src.layout || {};
  const t = src.typography || {};
  const c = src.colors || {};
  const cta = src.cta || {};

  return {
    enabled: src.enabled !== undefined ? Boolean(src.enabled) : true,
    eyebrow: typeof src.eyebrow === 'string' ? src.eyebrow.trim() : '',
    heading:
      typeof src.heading === 'string' && src.heading.trim() !== ''
        ? src.heading.trim()
        : d.heading,
    subheading:
      typeof src.subheading === 'string' && src.subheading.trim() !== ''
        ? src.subheading.trim()
        : d.subheading,
    cta: {
      enabled: cta.enabled !== undefined ? Boolean(cta.enabled) : true,
      label: typeof cta.label === 'string' && cta.label.trim() ? cta.label.trim() : d.cta.label,
      href: typeof cta.href === 'string' && cta.href.trim() ? cta.href.trim() : d.cta.href,
    },
    steps,
    layout: {
      maxWidth: clampNumber(l.maxWidth, 800, 1800, d.layout.maxWidth),
      paddingYDesktop: clampNumber(l.paddingYDesktop, 0, 200, d.layout.paddingYDesktop),
      paddingYMobile: clampNumber(l.paddingYMobile, 0, 160, d.layout.paddingYMobile),
      stepGap: clampNumber(l.stepGap, 12, 96, d.layout.stepGap),
      showConnectors: l.showConnectors !== undefined ? Boolean(l.showConnectors) : true,
      showHeartDivider: l.showHeartDivider !== undefined ? Boolean(l.showHeartDivider) : true,
      imageSizeDesktop: clampNumber(l.imageSizeDesktop, 140, 440, d.layout.imageSizeDesktop),
      imageSizeMobile: clampNumber(l.imageSizeMobile, 120, 340, d.layout.imageSizeMobile),
    },
    typography: {
      fontFamily: resolveEnum(t.fontFamily, ['inter', 'playfair', 'cormorant'], d.typography.fontFamily),
      headingSizeDesktop: resolveEnum(t.headingSizeDesktop, ['md', 'lg', 'xl', '2xl'], d.typography.headingSizeDesktop),
      headingSizeMobile: resolveEnum(t.headingSizeMobile, ['sm', 'md', 'lg', 'xl'], d.typography.headingSizeMobile),
      headingWeight: resolveEnum(t.headingWeight, ['normal', 'medium', 'semibold', 'bold'], d.typography.headingWeight),
    },
    colors: {
      pageBg: resolveSafeHex(c.pageBg, d.colors.pageBg),
      heading: resolveSafeHex(c.heading, d.colors.heading),
      subheading: resolveSafeHex(c.subheading, d.colors.subheading),
      stepNumberBg: resolveSafeHex(c.stepNumberBg, d.colors.stepNumberBg),
      stepNumberText: resolveSafeHex(c.stepNumberText, d.colors.stepNumberText),
      stepTitle: resolveSafeHex(c.stepTitle, d.colors.stepTitle),
      stepDescription: resolveSafeHex(c.stepDescription, d.colors.stepDescription),
      divider: resolveSafeHex(c.divider, d.colors.divider),
      accent: resolveSafeHex(c.accent, d.colors.accent),
      ctaBg: resolveSafeHex(c.ctaBg, d.colors.ctaBg),
      ctaText: resolveSafeHex(c.ctaText, d.colors.ctaText),
    },
  };
}
