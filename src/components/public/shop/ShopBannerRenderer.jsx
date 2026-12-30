'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { getFontFamilyCss } from '../home/heroStyle.utils';
import {
  resolveShopBannerConfig,
  resolveShopBannerMedia,
  resolveShopBannerVideoAttrs,
} from './shopBanner.utils';

const HEADLINE_DESKTOP = { sm: 'text-xl', md: 'text-2xl', lg: 'text-3xl', xl: 'text-4xl' };
const HEADLINE_MOBILE = { xs: 'text-base', sm: 'text-lg', md: 'text-xl', lg: 'text-2xl' };
const DESC_DESKTOP = { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg' };
const DESC_MOBILE = { xs: 'text-xs', sm: 'text-sm', md: 'text-base' };
const WEIGHT_MAP = { normal: 'font-normal', medium: 'font-medium', semibold: 'font-semibold', bold: 'font-bold' };
const LH_MAP = { tight: 'leading-tight', snug: 'leading-snug', normal: 'leading-normal', relaxed: 'leading-relaxed', loose: 'leading-loose' };

/**
 * ShopBannerRenderer — Shared Shop Banner renderer for public /shop and Admin Live Preview.
 * Preserves the exact legacy image-only campaign banner when headline/description/CTA are empty.
 */
export default function ShopBannerRenderer({
  config,
  viewport = 'desktop',
  isPreview = false,
  prefersReducedMotion = false,
}) {
  const [videoFailed, setVideoFailed] = useState(false);

  const resolved = resolveShopBannerConfig(config);
  const isMobile = viewport === 'mobile';
  const isTablet = viewport === 'tablet';
  const media = resolveShopBannerMedia(resolved, isMobile);
  const videoAttrs = resolveShopBannerVideoAttrs(resolved.videoPlayback, {
    prefersReducedMotion,
    isPreview,
  });

  useEffect(() => {
    setVideoFailed(false);
  }, [media.url, media.isVideo]);

  if (!isPreview && !resolved.enabled) {
    return null;
  }

  const heightPx = isMobile
    ? resolved.layout.heightMobile
    : isTablet
    ? resolved.layout.heightTablet
    : resolved.layout.heightDesktop;

  const hasContent = Boolean(
    resolved.headline ||
      resolved.description ||
      (resolved.cta.enabled && resolved.cta.label)
  );

  const verticalAlignClass =
    resolved.verticalAlign === 'top'
      ? 'items-start'
      : resolved.verticalAlign === 'bottom'
      ? 'items-end'
      : 'items-center';

  const horizontalAlignClass =
    resolved.contentAlign === 'center'
      ? 'mx-auto text-center items-center'
      : resolved.contentAlign === 'right'
      ? 'ml-auto text-right items-end'
      : 'mr-auto text-left items-start';

  const shouldRenderVideo = media.isVideo && !videoFailed;
  const displayImageUrl = shouldRenderVideo ? media.posterUrl : media.url;

  return (
    <motion.div
      initial={isPreview || prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{
        minHeight: `${heightPx}px`,
        backgroundColor: resolved.colors.sectionBg,
        fontFamily: getFontFamilyCss(resolved.typography.fontFamily),
      }}
      className={`group relative ${isPreview ? '' : 'mb-6'} flex ${verticalAlignClass} overflow-hidden rounded-2xl w-full`}
    >
      {/* Background Media */}
      {shouldRenderVideo ? (
        <video
          key={media.url}
          src={media.url}
          poster={media.posterUrl || undefined}
          autoPlay={videoAttrs.autoPlay}
          muted={videoAttrs.muted}
          loop={videoAttrs.loop}
          controls={videoAttrs.controls}
          playsInline={videoAttrs.playsInline}
          preload={videoAttrs.preload}
          onError={() => setVideoFailed(true)}
          style={{
            objectFit: media.objectFit,
            objectPosition: media.objectPosition,
          }}
          className="absolute inset-0 h-full w-full"
        />
      ) : displayImageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayImageUrl}
            alt={media.alt}
            aria-hidden={!media.alt}
            style={{
              objectFit: media.objectFit,
              objectPosition: media.objectPosition,
            }}
            className="absolute inset-0 h-full w-full"
          />
          {!resolved.overlay.enabled && (
            <>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F1C18]/25 via-transparent to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C6922D]/30 to-transparent" />
            </>
          )}
        </>
      ) : (
        <div className="absolute inset-0 h-full w-full bg-[radial-gradient(ellipse_70%_60%_at_70%_30%,rgba(198,146,45,0.25),transparent_65%)]" />
      )}

      {/* Configurable Overlay */}
      {resolved.overlay.enabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: resolved.overlay.color,
            opacity: resolved.overlay.opacity,
          }}
        />
      )}

      {/* Opt-in Content Layer (only rendered when headline, description, or enabled CTA is set) */}
      {hasContent && (
        <div
          className="relative z-10 w-full px-6 sm:px-10"
          style={{
            paddingTop: `${isMobile ? resolved.layout.paddingYMobile : resolved.layout.paddingYDesktop}px`,
            paddingBottom: `${isMobile ? resolved.layout.paddingYMobile : resolved.layout.paddingYDesktop}px`,
          }}
        >
          <div
            className={`flex flex-col gap-2.5 ${horizontalAlignClass}`}
            style={{ maxWidth: `${resolved.layout.contentMaxWidth}px` }}
          >
            {resolved.headline && (
              <h2
                style={{ color: resolved.colors.headline }}
                className={`${isMobile ? HEADLINE_MOBILE[resolved.typography.headlineSizeMobile] : HEADLINE_DESKTOP[resolved.typography.headlineSizeDesktop]} ${WEIGHT_MAP[resolved.typography.headlineWeight]} ${LH_MAP[resolved.typography.headlineLineHeight]} break-words`}
              >
                {resolved.headline}
              </h2>
            )}

            {resolved.description && (
              <p
                style={{ color: resolved.colors.description }}
                className={`${isMobile ? DESC_MOBILE[resolved.typography.descriptionSizeMobile] : DESC_DESKTOP[resolved.typography.descriptionSizeDesktop]} ${LH_MAP[resolved.typography.descriptionLineHeight]} break-words`}
              >
                {resolved.description}
              </p>
            )}

            {resolved.cta.enabled && resolved.cta.label && (
              <div className="pt-1">
                {isPreview ? (
                  <span
                    style={{
                      backgroundColor: resolved.colors.ctaBg,
                      color: resolved.colors.ctaText,
                      borderColor: resolved.colors.ctaBorder,
                    }}
                    className="inline-flex items-center justify-center rounded-md border px-4 py-2 text-xs font-medium"
                  >
                    {resolved.cta.label}
                  </span>
                ) : (
                  <Link
                    href={resolved.cta.href}
                    style={{
                      backgroundColor: resolved.colors.ctaBg,
                      color: resolved.colors.ctaText,
                      borderColor: resolved.colors.ctaBorder,
                    }}
                    className="inline-flex items-center justify-center rounded-md border px-5 py-2.5 text-xs sm:text-sm font-medium transition-opacity hover:opacity-90"
                  >
                    {resolved.cta.label}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
