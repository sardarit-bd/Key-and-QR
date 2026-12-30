'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Heart, ScanLine } from 'lucide-react';
import { getCategoryIcon } from '@/components/public/quote/category';
import { getFontFamilyCss } from '@/components/public/home/heroStyle.utils';
import { resolveHowItWorksPageConfig } from './howItWorksPage.utils';

const ICON_FALLBACKS = { Sparkles, Heart, ScanLine };

function resolveStepIcon(name) {
  if (name && ICON_FALLBACKS[name]) return ICON_FALLBACKS[name];
  try {
    return getCategoryIcon(name) || Sparkles;
  } catch {
    return Sparkles;
  }
}

const HEADING_DESKTOP_MAP = {
  md: 'text-4xl',
  lg: 'text-5xl',
  xl: 'text-[64px]',
  '2xl': 'text-7xl',
};

const HEADING_MOBILE_MAP = {
  sm: 'text-2xl',
  md: 'text-3xl',
  lg: 'text-4xl',
  xl: 'text-5xl',
};

const WEIGHT_MAP = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

function StepVisual({ step, sizePx, isPreview }) {
  const Icon = resolveStepIcon(step.icon);
  if (step.imageUrl) {
    return (
      <div
        className="relative shrink-0 overflow-hidden"
        style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
      >
        {isPreview ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={step.imageUrl}
            alt={step.title || 'Step illustration'}
            className="h-full w-full object-contain"
          />
        ) : (
          <Image
            src={step.imageUrl}
            alt={step.title || 'Step illustration'}
            fill
            sizes={`${sizePx}px`}
            className="object-contain"
            unoptimized={step.imageUrl.startsWith('http')}
          />
        )}
      </div>
    );
  }
  return (
    <div
      className="flex items-center justify-center rounded-full shrink-0"
      style={{
        width: `${Math.min(120, Math.round(sizePx * 0.45))}px`,
        height: `${Math.min(120, Math.round(sizePx * 0.45))}px`,
        backgroundColor: step.bgColor,
      }}
    >
      <Icon strokeWidth={1.5} className="h-10 w-10" style={{ color: step.iconColor }} />
    </div>
  );
}

/**
 * HowItWorksPageRenderer — Dedicated renderer for /how-it-works and its Admin Live Preview.
 * Preserves the original /how-it-works editorial design by default and is completely
 * independent from the Homepage HowItWorksRenderer.
 */
export default function HowItWorksPageRenderer({
  config,
  viewport = 'desktop',
  isPreview = false,
  prefersReducedMotion = false,
}) {
  const resolved = resolveHowItWorksPageConfig(config);
  if (!isPreview && !resolved.enabled) return null;

  const isMobile = viewport === 'mobile';
  const isTablet = viewport === 'tablet';
  const isDesktop = !isMobile && !isTablet;

  const headingClass = isMobile
    ? HEADING_MOBILE_MAP[resolved.typography.headingSizeMobile]
    : isTablet
    ? 'text-5xl'
    : HEADING_DESKTOP_MAP[resolved.typography.headingSizeDesktop];

  const desktopCols =
    resolved.steps.length === 1
      ? 'grid-cols-1 max-w-md mx-auto'
      : resolved.steps.length === 2
      ? 'grid-cols-2 max-w-3xl mx-auto'
      : resolved.steps.length === 3
      ? 'grid-cols-3'
      : 'grid-cols-4';

  const padY = isMobile ? resolved.layout.paddingYMobile : resolved.layout.paddingYDesktop;

  return (
    <main
      className="min-h-screen px-4 md:px-8 overflow-x-hidden"
      style={{
        backgroundColor: resolved.colors.pageBg,
        paddingTop: `${padY}px`,
        paddingBottom: `${padY}px`,
        fontFamily: getFontFamilyCss(resolved.typography.fontFamily),
      }}
    >
      <motion.div
        initial={isPreview || prefersReducedMotion ? false : { opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mx-auto"
        style={{ maxWidth: `${resolved.layout.maxWidth}px` }}
      >
        {/* Header Section */}
        <div className="text-center">
          {resolved.eyebrow && (
            <p
              className="mb-3 text-xs font-semibold uppercase tracking-[0.25em]"
              style={{ color: resolved.colors.accent }}
            >
              {resolved.eyebrow}
            </p>
          )}
          <h1
            className={`${headingClass} ${WEIGHT_MAP[resolved.typography.headingWeight]} leading-tight`}
            style={{ color: resolved.colors.heading }}
          >
            {resolved.heading}
          </h1>
          <p
            className={`mt-5 ${isMobile ? 'text-base' : 'text-lg lg:text-[20px]'} max-w-xl mx-auto leading-relaxed`}
            style={{ color: resolved.colors.subheading }}
          >
            {resolved.subheading}
          </p>
        </div>

        {/* 1. DESKTOP LAYOUT */}
        {isDesktop && (
          <div className="mt-20">
            {resolved.layout.showConnectors && resolved.steps.length > 1 && resolved.steps.length <= 4 && (
              <div className="flex items-center justify-center gap-8 xl:gap-12 mb-12">
                {resolved.steps.map((step, idx) => (
                  <div key={step.id} className="flex items-center gap-8 xl:gap-12">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-medium"
                      style={{
                        backgroundColor: resolved.colors.stepNumberBg,
                        color: resolved.colors.stepNumberText,
                      }}
                    >
                      {idx + 1}
                    </div>
                    {idx < resolved.steps.length - 1 && (
                      <div className="relative h-8 w-[220px] xl:w-[320px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/how-it-works/divider.png"
                          alt="divider"
                          className="h-full w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className={`grid ${desktopCols}`} style={{ gap: `${resolved.layout.stepGap}px` }}>
              {resolved.steps.map((step, idx) => (
                <div key={step.id} className="flex flex-col items-center text-center min-w-0">
                  {(!resolved.layout.showConnectors || resolved.steps.length > 4) && (
                    <div
                      className="mb-5 flex h-10 w-10 items-center justify-center rounded-full font-medium"
                      style={{
                        backgroundColor: resolved.colors.stepNumberBg,
                        color: resolved.colors.stepNumberText,
                      }}
                    >
                      {idx + 1}
                    </div>
                  )}
                  <StepVisual step={step} sizePx={resolved.layout.imageSizeDesktop} isPreview={isPreview} />
                  <h3
                    className="mt-6 text-[32px] leading-tight break-words"
                    style={{ color: resolved.colors.stepTitle }}
                  >
                    {step.title}
                  </h3>
                  <p
                    className="mt-4 max-w-[300px] text-[18px] leading-[1.7] break-words"
                    style={{ color: resolved.colors.stepDescription }}
                  >
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. TABLET LAYOUT */}
        {isTablet && (
          <div className="mt-16">
            <div className="grid grid-cols-3 gap-6">
              {resolved.steps.map((step, idx) => (
                <div key={step.id} className="flex flex-col items-center text-center min-w-0">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-full text-base font-medium mb-6"
                    style={{
                      backgroundColor: resolved.colors.stepNumberBg,
                      color: resolved.colors.stepNumberText,
                    }}
                  >
                    {idx + 1}
                  </div>
                  <StepVisual step={step} sizePx={200} isPreview={isPreview} />
                  <h3
                    className="mt-5 text-2xl leading-tight break-words"
                    style={{ color: resolved.colors.stepTitle }}
                  >
                    {step.title}
                  </h3>
                  <p
                    className="mt-3 max-w-[240px] text-sm leading-relaxed break-words"
                    style={{ color: resolved.colors.stepDescription }}
                  >
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. MOBILE LAYOUT */}
        {isMobile && (
          <div className="mt-12 space-y-16">
            {resolved.steps.map((step, idx) => (
              <div key={step.id} className="flex flex-col items-center text-center px-2 min-w-0">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full text-base font-medium mb-4"
                  style={{
                    backgroundColor: resolved.colors.stepNumberBg,
                    color: resolved.colors.stepNumberText,
                  }}
                >
                  {idx + 1}
                </div>
                <StepVisual step={step} sizePx={resolved.layout.imageSizeMobile} isPreview={isPreview} />
                <h3
                  className="mt-4 text-xl sm:text-2xl leading-tight break-words"
                  style={{ color: resolved.colors.stepTitle }}
                >
                  {step.title}
                </h3>
                <p
                  className="mt-2 max-w-[280px] text-sm sm:text-base leading-relaxed break-words"
                  style={{ color: resolved.colors.stepDescription }}
                >
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Decorative Luxury Heart Divider */}
        {resolved.layout.showHeartDivider && (
          <div className="mt-20 md:mt-24 flex items-center gap-6">
            <div className="h-px flex-1" style={{ backgroundColor: resolved.colors.divider }} />
            <div className="text-2xl" style={{ color: resolved.colors.accent }}>
              ♡
            </div>
            <div className="h-px flex-1" style={{ backgroundColor: resolved.colors.divider }} />
          </div>
        )}

        {/* CTA Button */}
        {resolved.cta.enabled && (
          <div className="mt-12 flex justify-center w-full px-2 sm:px-0">
            {isPreview ? (
              <span
                className="inline-flex items-center justify-center gap-4 rounded-md font-medium h-[58px] px-8 text-base"
                style={{
                  backgroundColor: resolved.colors.ctaBg,
                  color: resolved.colors.ctaText,
                }}
              >
                <span>{resolved.cta.label}</span>
                <ArrowRight size={20} className="shrink-0" />
              </span>
            ) : (
              <Link
                href={resolved.cta.href}
                className="group flex items-center justify-center gap-4 rounded-md font-medium transition hover:opacity-90 w-full sm:w-auto h-[58px] sm:h-[64px] lg:h-[68px] min-w-0 sm:min-w-[340px] lg:min-w-[380px] px-6 sm:px-8 lg:px-10 text-base sm:text-lg lg:text-[20px]"
                style={{
                  backgroundColor: resolved.colors.ctaBg,
                  color: resolved.colors.ctaText,
                }}
              >
                <span>{resolved.cta.label}</span>
                <ArrowRight size={20} className="transition group-hover:translate-x-1 shrink-0" />
              </Link>
            )}
          </div>
        )}
      </motion.div>
    </main>
  );
}
