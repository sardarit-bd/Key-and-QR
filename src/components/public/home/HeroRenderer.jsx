'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { Gift } from 'lucide-react';
import { DEFAULT_HERO } from '@/hooks/dashboard/useAdminHero';
import { getCategoryIcon } from '@/components/public/quote/category';
import {
  resolveHeroMedia,
  resolveHeroOverlay,
  resolveHeroLayout,
  resolveHeroVisibility,
} from './heroMedia.utils';
import {
  resolveHeroTypography,
  resolveHeroColors,
  resolveHeroButtons,
  resolveHeroSpacing,
  resolveHeroPosition,
  resolveHeroAnimation,
  resolveHeroMediaPresentation,
  getFontFamilyCss,
} from './heroStyle.utils';

function resolveFeatureIcon(name) {
  try {
    return getCategoryIcon(name) || Gift;
  } catch {
    return Gift;
  }
}

const HEADLINE_SIZE_DESKTOP = {
  md: 'text-3xl md:text-4xl',
  lg: 'text-4xl md:text-5xl',
  xl: 'text-4xl sm:text-5xl md:text-6xl xl:text-[64px]',
  '2xl': 'text-5xl sm:text-6xl md:text-7xl',
};

const HEADLINE_SIZE_MOBILE = {
  sm: 'text-xl',
  md: 'text-2xl',
  lg: 'text-3xl',
  xl: 'text-4xl',
};

const WEIGHT_MAP = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

const LINE_HEIGHT_MAP = {
  tight: 'leading-[1.15]',
  snug: 'leading-snug',
  normal: 'leading-normal',
  relaxed: 'leading-relaxed',
  loose: 'leading-loose',
};

const TRACKING_MAP = {
  tight: 'tracking-[-0.01em]',
  normal: 'tracking-normal',
  wide: 'tracking-wider',
  widest: 'tracking-[0.25em]',
};

const TRANSFORM_MAP = {
  none: 'normal-case',
  uppercase: 'uppercase',
  capitalize: 'capitalize',
};

const BUTTON_SIZE_MAP = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-8 py-4 text-sm',
  lg: 'px-10 py-4 text-base',
};

const BUTTON_SIZE_PREVIEW_MAP = {
  sm: 'px-2.5 py-1 text-[10px]',
  md: 'px-3.5 py-1.5 text-[11px]',
  lg: 'px-4 py-2 text-xs',
};

const BUTTON_RADIUS_MAP = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-xl',
  full: 'rounded-full',
};

/**
 * HeroRenderer — Single shared Hero presentation component used by both
 * public Hero.jsx and AdminHeroPage.jsx Live Preview.
 */
export default function HeroRenderer({
  config,
  isMobile = false,
  isPreview = false,
  prefersReducedMotion = false,
  ctaLink = '/shop',
  secondaryCtaLink = '/how-it-works',
}) {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: false, amount: 0.15 });
  const [videoFailed, setVideoFailed] = useState(false);

  const eyebrow = config?.eyebrow ?? DEFAULT_HERO.eyebrow;
  const title = config?.title ?? DEFAULT_HERO.title;
  const description = config?.description ?? DEFAULT_HERO.description;
  const primaryLabel = config?.primaryCta?.label ?? 'Shop Collection';
  const primaryHref = config?.primaryCta?.href || ctaLink || '/shop';
  const secondaryLabel = config?.secondaryCta?.label ?? 'How It Works';
  const secondaryHref = config?.secondaryCta?.href || secondaryCtaLink || '/how-it-works';

  const media = resolveHeroMedia(config, isMobile);
  const mediaPresentation = resolveHeroMediaPresentation(config, isMobile);
  const overlay = resolveHeroOverlay(config);
  const layout = resolveHeroLayout(config);
  const visibility = resolveHeroVisibility(config);
  const typography = resolveHeroTypography(config);
  const colors = resolveHeroColors(config);
  const buttons = resolveHeroButtons(config);
  const spacing = resolveHeroSpacing(config);
  const position = resolveHeroPosition(config, isMobile);
  const animation = resolveHeroAnimation(config);

  const features = (Array.isArray(config?.features) && config.features.length > 0
    ? config.features
        .filter((f) => f.enabled !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [
        { icon: 'Gift', title: 'Gift a Personal Message' },
        { icon: 'Sun', title: 'Discover Daily Inspiration' },
        { icon: 'Heart', title: 'Keep What Matters' },
      ]
  ).map((f, i) => ({
    id: f._id || f.order || i + 1,
    icon: resolveFeatureIcon(f.icon),
    title: f.title || '',
    description: f.description || '',
  }));

  useEffect(() => {
    setVideoFailed(false);
  }, [media.url, media.isVideo]);

  if (!isPreview && config?.enabled === false) {
    return null;
  }

  const animateEnabled = !isPreview && !prefersReducedMotion && animation.enabled && animation.preset !== 'none';
  const durationSec = animation.durationMs / 1000;
  const staggerSec = animation.staggerMs / 1000;

  const containerVariants = {
    hidden: { opacity: animateEnabled ? 0 : 1 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: staggerSec, delayChildren: 0.05 },
    },
  };

  const itemVariants = {
    hidden: !animateEnabled
      ? { opacity: 1, y: 0, scale: 1 }
      : animation.preset === 'fade'
      ? { opacity: 0 }
      : animation.preset === 'zoom'
      ? { opacity: 0, scale: 0.96 }
      : { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: durationSec, ease: [0.25, 0.1, 0.1, 1] },
    },
  };

  const verticalAlignClass =
    position.vertical === 'top'
      ? 'items-start'
      : position.vertical === 'bottom'
      ? 'items-end'
      : 'items-center';

  const horizontalPositionClass =
    position.horizontal === 'center' || position.horizontal === 'custom'
      ? 'mx-auto'
      : position.horizontal === 'right'
      ? 'ml-auto'
      : 'mr-auto';

  const contentBoxAlignClass =
    layout.textAlign === 'center'
      ? 'text-center items-center'
      : layout.textAlign === 'right'
      ? 'text-right items-end'
      : 'text-left items-start';

  const ctaJustifyClass =
    layout.textAlign === 'center'
      ? 'justify-center'
      : layout.textAlign === 'right'
      ? 'justify-end'
      : 'justify-start';

  const hasCustomOffset = position.translateX !== 0 || position.translateY !== 0;
  const contentGroupStyle = {
    width: `${spacing.contentWidth}%`,
    ...(isPreview ? {} : { maxWidth: `${spacing.contentMaxWidth}px` }),
    ...(hasCustomOffset
      ? { transform: `translate(${position.translateX}%, ${position.translateY}%)` }
      : {}),
  };

  const buildButtonInlineStyle = (btn) => {
    const isNone = btn.borderStyle === 'none' || btn.borderWidth === 0;
    return {
      backgroundColor: btn.bg,
      color: btn.text,
      borderColor: isNone ? 'transparent' : btn.border,
      borderWidth: isNone ? '0px' : `${btn.borderWidth}px`,
      borderStyle: isNone ? 'none' : btn.borderStyle,
    };
  };

  const shouldRenderVideo = media.isVideo && !prefersReducedMotion && !videoFailed;
  const displayImageUrl = shouldRenderVideo ? media.posterUrl : media.url;

  const headlineClass = isPreview
    ? isMobile
      ? 'text-base font-bold'
      : 'text-lg sm:text-xl font-bold'
    : `${isMobile ? HEADLINE_SIZE_MOBILE[typography.headline.sizeMobile] : HEADLINE_SIZE_DESKTOP[typography.headline.sizeDesktop]} ${WEIGHT_MAP[typography.headline.weight]}`;

  const buttonSizeClass = isPreview
    ? BUTTON_SIZE_PREVIEW_MAP[buttons.size]
    : BUTTON_SIZE_MAP[buttons.size];
  const buttonRadiusClass = BUTTON_RADIUS_MAP[buttons.radius];

  const sectionStyle = isPreview
    ? {
        backgroundColor: colors.sectionBg,
        fontFamily: getFontFamilyCss(typography.fontFamily),
      }
    : {
        backgroundColor: colors.sectionBg,
        minHeight: `${isMobile ? spacing.minHeightMobile : spacing.minHeightDesktop}vh`,
        fontFamily: getFontFamilyCss(typography.fontFamily),
      };

  return (
    <motion.section
      ref={sectionRef}
      initial={animateEnabled ? 'hidden' : 'visible'}
      animate={animateEnabled ? (isInView ? 'visible' : 'hidden') : 'visible'}
      style={sectionStyle}
      className={`relative w-full flex ${verticalAlignClass} overflow-hidden ${isPreview ? 'h-full' : ''}`}
    >
      {/* Background Media */}
      <div className="absolute inset-0 w-full h-full">
        <div className="relative w-full h-full">
          {shouldRenderVideo ? (
            <video
              key={media.url}
              src={media.url}
              poster={media.posterUrl || undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
              onError={() => setVideoFailed(true)}
              style={{
                objectFit: mediaPresentation.objectFit,
                objectPosition: mediaPresentation.objectPosition,
              }}
              className="w-full h-full"
            />
          ) : isPreview ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={displayImageUrl}
              alt={media.alt}
              style={{
                objectFit: mediaPresentation.objectFit,
                objectPosition: mediaPresentation.objectPosition,
              }}
              className="w-full h-full"
            />
          ) : (
            <Image
              src={displayImageUrl}
              alt={media.alt}
              fill
              sizes="100vw"
              style={{
                objectFit: mediaPresentation.objectFit,
                objectPosition: mediaPresentation.objectPosition,
              }}
              priority
              quality={95}
              unoptimized={displayImageUrl.startsWith('http')}
            />
          )}
        </div>
      </div>

      {/* Configurable Overlay */}
      {overlay.enabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            backgroundColor: overlay.color,
            opacity: overlay.opacity,
          }}
        />
      )}

      {/* Content Container */}
      <div
        className={`relative z-10 w-full ${
          isPreview ? 'p-5' : 'max-w-[1440px] mx-auto px-6 sm:px-12 md:px-16 lg:px-24'
        }`}
        style={
          isPreview
            ? position.edgePaddingX > 0
              ? {
                  paddingLeft: `${Math.round(position.edgePaddingX * 0.25) + 20}px`,
                  paddingRight: `${Math.round(position.edgePaddingX * 0.25) + 20}px`,
                }
              : undefined
            : {
                paddingTop: `${isMobile ? spacing.paddingYMobile : spacing.paddingYDesktop}px`,
                paddingBottom: `${isMobile ? spacing.paddingYMobile : spacing.paddingYDesktop}px`,
                ...(position.edgePaddingX > 0
                  ? {
                      paddingLeft: `${position.edgePaddingX}px`,
                      paddingRight: `${position.edgePaddingX}px`,
                    }
                  : {}),
              }
        }
      >
        <div
          className={`flex flex-col transition-transform duration-200 ${horizontalPositionClass} ${contentBoxAlignClass}`}
          style={contentGroupStyle}
        >
          <motion.div
            className="w-full flex flex-col"
            style={{ gap: `${isPreview ? 10 : spacing.contentGap}px` }}
            variants={containerVariants}
          >
            {/* Eyebrow */}
            {visibility.showEyebrow && eyebrow && (
              <motion.div variants={itemVariants}>
                <div className={`inline-flex items-center gap-1.5 ${ctaJustifyClass}`}>
                  <span style={{ color: colors.eyebrow }} className={isPreview ? 'text-xs' : 'text-base md:text-lg'}>
                    ✦
                  </span>
                  <span
                    style={{ color: colors.eyebrow }}
                    className={`${isPreview ? 'text-[9px]' : typography.eyebrow.size === 'sm' ? 'text-xs sm:text-sm' : 'text-[10px] sm:text-xs'} ${TRACKING_MAP[typography.eyebrow.letterSpacing]} ${TRANSFORM_MAP[typography.eyebrow.transform]} font-bold`}
                  >
                    {eyebrow}
                  </span>
                </div>
              </motion.div>
            )}

            {/* Headline */}
            <motion.h1
              variants={itemVariants}
              style={{ color: colors.headline }}
              className={`${headlineClass} ${LINE_HEIGHT_MAP[typography.headline.lineHeight]} ${TRACKING_MAP[typography.headline.letterSpacing]} ${TRANSFORM_MAP[typography.headline.transform]} whitespace-pre-line`}
            >
              {title}
            </motion.h1>

            {/* Description */}
            {description && (
              <motion.p
                variants={itemVariants}
                style={{ color: colors.description }}
                className={`${isPreview ? 'text-[11px] line-clamp-3 max-w-xs' : 'text-sm sm:text-base md:text-lg max-w-md md:max-w-lg'} ${LINE_HEIGHT_MAP[typography.description.lineHeight]} ${
                  layout.textAlign === 'center'
                    ? 'mx-auto'
                    : layout.textAlign === 'right'
                    ? 'ml-auto'
                    : ''
                }`}
              >
                {description}
              </motion.p>
            )}

            {/* CTA Buttons */}
            <motion.div
              variants={itemVariants}
              style={{ gap: `${isPreview ? 8 : buttons.gap}px` }}
              className={`flex flex-wrap ${isPreview ? '' : 'flex-col sm:flex-row pt-2'} ${ctaJustifyClass}`}
            >
              {isPreview ? (
                <span
                  style={buildButtonInlineStyle(buttons.primary)}
                  className={`font-medium text-center ${buttonSizeClass} ${buttonRadiusClass}`}
                >
                  {primaryLabel}
                </span>
              ) : (
                <Link
                  href={primaryHref}
                  style={buildButtonInlineStyle(buttons.primary)}
                  className={`font-medium tracking-wide transition-all duration-300 hover:opacity-90 hover:shadow-xl text-center active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${buttonSizeClass} ${buttonRadiusClass}`}
                >
                  {primaryLabel}
                </Link>
              )}

              {visibility.showSecondaryCta && secondaryLabel && (
                isPreview ? (
                  <span
                    style={buildButtonInlineStyle(buttons.secondary)}
                    className={`font-medium text-center backdrop-blur-sm ${buttonSizeClass} ${buttonRadiusClass}`}
                  >
                    {secondaryLabel}
                  </span>
                ) : (
                  <Link
                    href={secondaryHref}
                    style={buildButtonInlineStyle(buttons.secondary)}
                    className={`font-medium tracking-wide transition-all duration-300 hover:opacity-90 text-center backdrop-blur-sm active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${buttonSizeClass} ${buttonRadiusClass}`}
                  >
                    {secondaryLabel}
                  </Link>
                )
              )}
            </motion.div>

            {/* Feature Highlights */}
            {visibility.showFeatures && features.length > 0 && (
              <motion.div
                variants={itemVariants}
                className={`grid ${isPreview ? 'grid-cols-3 gap-2 pt-2 w-full' : 'grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-4 md:gap-8 pt-6 max-w-[650px]'} ${
                  layout.textAlign === 'center'
                    ? 'mx-auto'
                    : layout.textAlign === 'right'
                    ? 'ml-auto'
                    : ''
                }`}
              >
                {(isPreview ? features.slice(0, 3) : features).map((feature) => {
                  const IconComponent = feature.icon;
                  return (
                    <div
                      key={feature.id}
                      className={`flex ${isPreview ? 'flex-col items-center text-center gap-1' : 'flex-row sm:flex-col items-center sm:text-center gap-4 sm:gap-2'}`}
                    >
                      <div className={isPreview ? '' : 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white shadow-sm sm:shadow-none sm:bg-transparent sm:h-auto sm:w-auto sm:mb-2'}>
                        <IconComponent
                          strokeWidth={1.5}
                          style={{ color: colors.featureIcon }}
                          className={isPreview ? 'h-3.5 w-3.5' : 'h-6 w-6 sm:h-8 sm:w-8'}
                        />
                      </div>
                      <span
                        style={{ color: colors.featureTitle }}
                        className={isPreview ? 'text-[9px] font-medium line-clamp-1' : 'text-sm md:text-base font-medium leading-tight max-w-[150px]'}
                      >
                        {feature.title}
                      </span>
                      {!isPreview && feature.description && (
                        <span
                          style={{ color: colors.description }}
                          className="text-xs leading-snug max-w-[180px]"
                        >
                          {feature.description}
                        </span>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>

      {!isPreview && (
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gray-300/40 to-transparent" />
      )}
    </motion.section>
  );
}
