'use client';

/**
 * Shared User Dashboard card surface tokens.
 * Single source of truth for card background, border, radius, elevation, and hover.
 */
export const DASHBOARD_CARD_SURFACE =
  'rounded-2xl bg-card border border-white/6 ' +
  'light:border-[#E8DFCE]/80 light:bg-[#FBF7EF]/55';

export const DASHBOARD_CARD_SHADOW =
  'shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)] ' +
  'light:shadow-[0_20px_50px_-20px_rgba(100,72,24,0.28),0_10px_30px_-18px_rgba(100,72,24,0.16)]';

export const DASHBOARD_CARD_HOVER =
  'hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-[0_24px_48px_-16px_rgb(0_0_0/0.55)]';
