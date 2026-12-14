'use client';

// ============================================================
// Premium Favorites card design constants.
// Category chip themes/labels/images now come from the centralized
// @/components/public/quote/category layer (see FavoriteCard.jsx) — no per-slug
// constants live here anymore.
// ============================================================

import {
  DASHBOARD_CARD_SURFACE,
  DASHBOARD_CARD_SHADOW,
  DASHBOARD_CARD_HOVER,
} from '@/components/dashboard/shared/DashboardCard';

export const FAVORITE_CARD_SURFACE = `${DASHBOARD_CARD_SURFACE} ${DASHBOARD_CARD_SHADOW}`;

export const FAVORITE_HOVER = DASHBOARD_CARD_HOVER;

export const ACTION_ICON_CLASS =
  'h-8 w-8 cursor-pointer rounded-full bg-white/10 text-white/90 backdrop-blur-md transition-all duration-300 ' +
  'hover:-translate-y-0.5 hover:bg-white/15 hover:text-white active:scale-95 ' +
  'dark:hover:bg-white/10 dark:hover:text-white ' +
  'light:bg-white/72 light:text-[#6F5D46] light:backdrop-blur-[12px] ' +
  'light:shadow-[0_4px_16px_-8px_rgba(120,85,30,0.22)] ' +
  'light:hover:bg-white/85 light:hover:text-[#4A3C2D] light:hover:shadow-[0_8px_24px_-10px_rgba(120,85,30,0.3)]';
