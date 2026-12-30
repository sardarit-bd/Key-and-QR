'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { ScanLine, SunMedium, Bookmark, Send, Sparkles, PlayCircle } from 'lucide-react';
import { PiStarFourFill } from 'react-icons/pi';
import { getCategoryIcon } from '@/components/public/quote/category';
import {
  resolveHowItWorksConfig,
  resolveHowItWorksVideoAttrs,
} from './howItWorks.utils';

const STEP_ICON_FALLBACKS = {
  ScanLine,
  SunMedium,
  Bookmark,
  Send,
  Sparkles,
};

function resolveStepIcon(iconName) {
  if (iconName && STEP_ICON_FALLBACKS[iconName]) {
    return STEP_ICON_FALLBACKS[iconName];
  }
  try {
    return getCategoryIcon(iconName) || Sparkles;
  } catch {
    return Sparkles;
  }
}

const sectionVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
};

const headingVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.1, 0.1, 1] } },
};

const badgeVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.45, ease: 'easeOut' } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.1, ease: [0.25, 0.1, 0.1, 1] },
  }),
};

const iconVariants = {
  hover: { scale: 1.08, transition: { duration: 0.25, ease: 'easeOut' } },
};

function StepMedia({ step, sizeClass, iconSizeClass }) {
  const Icon = resolveStepIcon(step.icon);
  if (step.imageUrl) {
    return (
      <div className={`mx-auto overflow-hidden rounded-full bg-[#F2EFEB] flex items-center justify-center ${sizeClass}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={step.imageUrl}
          alt={step.title || 'Step illustration'}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  return (
    <motion.div
      variants={iconVariants}
      whileHover="hover"
      className={`mx-auto flex items-center justify-center rounded-full bg-[#F2EFEB] ${sizeClass}`}
    >
      <Icon strokeWidth={1.5} className={`${iconSizeClass} text-black`} />
    </motion.div>
  );
}

/**
 * HowItWorksRenderer — Shared renderer for both Public Homepage and Admin Live Preview.
 * Driven strictly by `viewport` ('desktop' | 'tablet' | 'mobile') so preview and public match.
 */
export default function HowItWorksRenderer({
  config,
  viewport = 'desktop',
  isPreview = false,
  prefersReducedMotion = false,
}) {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: false, amount: 0.15 });
  const [videoError, setVideoError] = useState(false);

  const resolved = resolveHowItWorksConfig(config);
  const videoAttrs = resolveHowItWorksVideoAttrs(resolved.video, {
    prefersReducedMotion,
    isPreview,
  });

  useEffect(() => {
    setVideoError(false);
  }, [resolved.video.url]);

  if (!isPreview && !resolved.enabled) {
    return null;
  }

  const animateEnabled = !isPreview && !prefersReducedMotion;
  const isMobileView = viewport === 'mobile';
  const isTabletView = viewport === 'tablet';

  const desktopColsClass =
    resolved.steps.length === 1
      ? 'grid-cols-1 max-w-sm mx-auto'
      : resolved.steps.length === 2
      ? 'grid-cols-2 max-w-2xl mx-auto'
      : resolved.steps.length === 3
      ? 'grid-cols-3 max-w-4xl mx-auto'
      : 'grid-cols-4';

  return (
    <motion.section
      ref={sectionRef}
      variants={sectionVariants}
      initial={animateEnabled ? 'hidden' : 'visible'}
      animate={animateEnabled ? (isInView ? 'visible' : 'hidden') : 'visible'}
      className="py-12 px-6 bg-[#FAF9F7] overflow-hidden"
    >
      <div
        className={`mx-auto max-w-[1440px] ${
          isMobileView ? 'px-0' : isTabletView ? 'px-6' : 'px-16 xl:px-24'
        }`}
      >
        <div className={isMobileView ? 'py-8' : 'py-12'}>
          {/* Heading & Subheading */}
          <div className="text-center">
            <motion.div
              variants={badgeVariants}
              initial={animateEnabled ? 'hidden' : 'visible'}
              animate={animateEnabled ? (isInView ? 'visible' : 'hidden') : 'visible'}
              className="mb-4 flex items-center justify-center gap-4"
            >
              <div className="h-px w-12 bg-[#D9C7A1]" />
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#5A5A5A]">
                {resolved.heading}
              </span>
              <div className="h-px w-12 bg-[#D9C7A1]" />
            </motion.div>

            <motion.h2
              variants={headingVariants}
              initial={animateEnabled ? 'hidden' : 'visible'}
              animate={animateEnabled ? (isInView ? 'visible' : 'hidden') : 'visible'}
              className={`${
                isMobileView ? 'text-2xl' : isTabletView ? 'text-4xl' : 'text-5xl'
              } text-black`}
            >
              {resolved.subheading}
            </motion.h2>
          </div>

          {/* MODE B: DEMONSTRATION VIDEO */}
          {resolved.mode === 'video' ? (
            <div className={isMobileView ? 'mt-10' : 'mt-14'}>
              <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[#E6DCC7] bg-black shadow-md aspect-video relative">
                {resolved.video.url && !videoError ? (
                  <video
                    key={resolved.video.url}
                    src={resolved.video.url}
                    poster={resolved.video.posterUrl || undefined}
                    autoPlay={videoAttrs.autoPlay}
                    muted={videoAttrs.muted}
                    loop={videoAttrs.loop}
                    controls={videoAttrs.controls}
                    playsInline={videoAttrs.playsInline}
                    preload={videoAttrs.preload}
                    onError={() => setVideoError(true)}
                    className="h-full w-full object-cover"
                    aria-label={`${resolved.heading} demonstration video`}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#F2EFEB] px-6 text-center text-[#5A5A5A]">
                    {resolved.video.posterUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={resolved.video.posterUrl}
                        alt={resolved.heading}
                        className="absolute inset-0 h-full w-full object-cover opacity-40"
                      />
                    ) : null}
                    <PlayCircle className="relative z-10 h-12 w-12 text-[#8C7355]" strokeWidth={1.5} />
                    <p className="relative z-10 text-sm font-medium text-black">
                      {videoError
                        ? 'Unable to load demonstration video right now.'
                        : 'Demonstration video coming soon.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* MODE A: ILLUSTRATED STEPS */
            <>
              {/* Desktop View */}
              {!isMobileView && !isTabletView && (
                <div className="relative mt-20">
                  <div className={`grid ${desktopColsClass} gap-6 xl:gap-12`}>
                    {resolved.steps.map((step, index) => (
                      <motion.div
                        key={step.id}
                        custom={index}
                        variants={itemVariants}
                        initial={animateEnabled ? 'hidden' : 'visible'}
                        animate={animateEnabled ? (isInView ? 'visible' : 'hidden') : 'visible'}
                        className="relative text-center"
                      >
                        {index < resolved.steps.length - 1 && resolved.steps.length <= 4 && (
                          <div className="absolute left-[74%] top-[38px] w-[68%]">
                            <div className="relative border-t border-dashed border-[#E6DCC7]">
                              <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 text-[#D6B77A]">
                                <PiStarFourFill />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="absolute left-1/2 -translate-x-1/2 -top-3 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black text-sm font-semibold text-white">
                          {index + 1}
                        </div>

                        <StepMedia step={step} sizeClass="h-18 w-18" iconSizeClass="h-8 w-8" />

                        <h3 className="mt-8 text-2xl xl:text-3xl text-black break-words">
                          {step.title}
                        </h3>

                        <p className="mx-auto mt-4 max-w-[220px] text-base xl:text-lg leading-relaxed text-[#444] break-words">
                          {step.description}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tablet View */}
              {isTabletView && (
                <div className="relative mt-16">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-12 max-w-[700px] mx-auto">
                    {resolved.steps.map((step, index) => (
                      <motion.div
                        key={step.id}
                        custom={index}
                        variants={itemVariants}
                        initial={animateEnabled ? 'hidden' : 'visible'}
                        animate={animateEnabled ? (isInView ? 'visible' : 'hidden') : 'visible'}
                        className="relative text-center bg-white border border-[#F0ECE6] rounded-2xl p-8 shadow-sm"
                      >
                        <div className="absolute left-6 top-6 flex h-7 w-7 items-center justify-center rounded-full bg-black text-xs font-semibold text-white">
                          {index + 1}
                        </div>

                        <StepMedia step={step} sizeClass="h-16 w-16" iconSizeClass="h-7 w-7" />

                        <h3 className="mt-5 text-xl text-black break-words">
                          {step.title}
                        </h3>

                        <p className="mx-auto mt-3 max-w-[240px] text-sm leading-relaxed text-[#555] break-words">
                          {step.description}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mobile View */}
              {isMobileView && (
                <div className="mt-12 px-2">
                  <div className="relative space-y-10">
                    {resolved.steps.length > 1 && (
                      <div className="absolute left-[28px] top-8 bottom-8 w-px bg-[#E6DCC7]" />
                    )}
                    {resolved.steps.map((step, index) => (
                      <motion.div
                        key={step.id}
                        custom={index}
                        variants={itemVariants}
                        initial={animateEnabled ? 'hidden' : 'visible'}
                        animate={animateEnabled ? (isInView ? 'visible' : 'hidden') : 'visible'}
                        className="relative flex items-start gap-4"
                      >
                        <div className="relative shrink-0">
                          <div className="absolute -top-2 -left-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black text-xs font-semibold text-white">
                            {index + 1}
                          </div>
                          <StepMedia step={step} sizeClass="h-14 w-14" iconSizeClass="h-6 w-6" />
                        </div>

                        <div className="pt-1 min-w-0">
                          <h3 className="text-lg font-medium text-black break-words">
                            {step.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#555] break-words">
                            {step.description}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </motion.section>
  );
}
