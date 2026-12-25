'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { useSubscriptionStore } from '@/store/subscriptionStore';

/**
 * Digital-Only User Onboarding & Trial Exhaustion Experience.
 *
 * Modes:
 * - "welcome": First experience ("Experience MyInspireTag")
 * - "intro":   Digital trial intro ("3 free quotes to explore the experience.")
 * - "exhausted": Post-3-quotes upgrade ("You've finished your 3 free quotes.")
 */
export default function DigitalOnboardingExperience({
  mode = null,
  trialLimit = 3,
  trialRemaining = 3,
  isReceiving = false,
  onStartTrial,
  onRevealFirst,
  onLearnMore,
  onDismiss,
}) {
  const reduceMotion = useReducedMotion();
  const { plans, fetchPlans } = useSubscriptionStore();

  useEffect(() => {
    if (mode === 'exhausted' && (!Array.isArray(plans) || plans.length === 0)) {
      fetchPlans();
    }
  }, [mode, plans, fetchPlans]);

  useEffect(() => {
    if (!mode) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onDismiss?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, onDismiss]);

  const formattedPrice = useMemo(() => {
    const subPlan = Array.isArray(plans)
      ? plans.find((p) => p.name === 'subscriber')
      : null;
    if (subPlan?.price == null) return null;
    const cycle = subPlan.interval === 'year' ? '/year' : '/month';
    return `$${Number(subPlan.price).toFixed(2)}${cycle}`;
  }, [plans]);

  const totalDots = Math.max(1, Number(trialLimit) || 3);
  const activeDots = Math.min(totalDots, Math.max(0, Number(trialRemaining ?? totalDots)));
  const consumedDots = totalDots - activeDots;

  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="digital-onboarding-heading"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#070b14] text-white"
        >
          {/* Subtle atmospheric mountain/horizon background */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 80% 45% at 50% 68%, rgba(230, 185, 128, 0.22) 0%, rgba(45, 52, 74, 0.45) 45%, #070b14 100%)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/70" />
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close modal"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 backdrop-blur-md text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-between px-6 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-center">
            {/* Brand Header */}
            <div className="flex flex-col items-center gap-2 pt-2">
              <img
                src="/logo/MyInspireTag-White-Logo.png"
                alt="MyInspireTag"
                className="h-11 w-11 object-contain drop-shadow-[0_2px_14px_rgba(230,199,156,0.35)]"
              />
              <span
                className="text-lg tracking-wide text-white/95"
                style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
              >
                MyInspireTag
              </span>
            </div>

            {/* Center Content */}
            <motion.div
              key={mode}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="my-auto flex w-full flex-col items-center py-8"
            >
              {mode === 'welcome' && (
                <>
                  <h2
                    id="digital-onboarding-heading"
                    className="text-3xl sm:text-4xl font-normal tracking-tight text-white leading-[1.15] mb-3"
                    style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
                  >
                    Experience MyInspireTag
                  </h2>
                  <p className="text-sm text-white/75 font-light leading-relaxed max-w-[320px] mb-8">
                    Discover daily inspiration with a 3-quote digital trial. No physical tag needed to start.
                  </p>

                  <div className="flex w-full flex-col gap-3">
                    <button
                      type="button"
                      onClick={onStartTrial}
                      className="cursor-pointer inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#EFE7DC] text-[#1A1714] px-6 text-sm font-semibold shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:bg-[#F7F1E8] active:scale-[0.98] transition"
                    >
                      <span>Try MyInspireTag (3 Free Quotes)</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>

                    <Link
                      href="/shop"
                      onClick={onDismiss}
                      className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/25 bg-white/5 hover:bg-white/15 px-6 text-sm font-medium text-white transition"
                    >
                      Get a Physical MyInspireTag
                    </Link>

                    <button
                      type="button"
                      onClick={onDismiss}
                      className="mt-2 cursor-pointer text-xs font-medium text-white/60 hover:text-white/90 transition"
                    >
                      Maybe later
                    </button>
                  </div>
                </>
              )}

              {mode === 'intro' && (
                <>
                  {/* Three-step quote-credit indicator (non-interactive, backend-authoritative) */}
                  <div
                    className="pointer-events-none select-none flex items-center justify-center mb-7"
                    aria-label={`${activeDots} of ${totalDots} free quotes available`}
                  >
                    {Array.from({ length: totalDots }).map((_, idx) => {
                      const isConsumed = idx < consumedDots;
                      const stepNumber = idx + 1;
                      return (
                        <div key={idx} className="flex items-center">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm transition-all duration-300 ${
                              isConsumed
                                ? 'border-white/15 bg-white/[0.04] text-white/35'
                                : 'border-[#E6C79C]/75 bg-[#EFE7DC]/12 text-[#F3DEC0] shadow-[0_0_18px_rgba(230,199,156,0.2)]'
                            }`}
                            style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
                          >
                            {isConsumed ? (
                              <Check className="h-3.5 w-3.5 text-white/40" strokeWidth={2} aria-hidden="true" />
                            ) : (
                              <span>{stepNumber}</span>
                            )}
                          </div>
                          {idx < totalDots - 1 && (
                            <span
                              aria-hidden="true"
                              className={`h-px w-7 transition-colors duration-300 ${
                                idx < consumedDots ? 'bg-white/15' : 'bg-[#E6C79C]/35'
                              }`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <h2
                    id="digital-onboarding-heading"
                    className="text-2xl sm:text-3xl font-normal tracking-tight text-white leading-[1.2] mb-8 max-w-[300px]"
                    style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
                  >
                    {totalDots} free quotes to explore the experience.
                  </h2>

                  <div className="flex w-full flex-col gap-3">
                    <button
                      type="button"
                      disabled={isReceiving}
                      onClick={onRevealFirst}
                      className="cursor-pointer inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#EFE7DC] text-[#1A1714] px-6 text-sm font-semibold shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:bg-[#F7F1E8] active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait transition"
                    >
                      <span>{isReceiving ? 'Revealing...' : 'Reveal Your First Quote'}</span>
                      {!isReceiving && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    </button>

                    <button
                      type="button"
                      onClick={onLearnMore}
                      className="mt-2 cursor-pointer text-xs font-medium text-white/65 hover:text-white transition"
                    >
                      Learn More
                    </button>
                  </div>
                </>
              )}

              {mode === 'exhausted' && (
                <>
                  <h2
                    id="digital-onboarding-heading"
                    className="text-3xl sm:text-4xl font-normal tracking-tight text-white leading-[1.15] mb-3"
                    style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
                  >
                    You&apos;ve finished your 3 free quotes.
                  </h2>
                  <p className="text-sm text-white/75 font-light leading-relaxed max-w-[320px] mb-8">
                    Continue your journey with unlimited daily inspiration, more categories and full access.
                  </p>

                  <div className="flex w-full flex-col gap-3">
                    <Link
                      href="/dashboard/user/premium"
                      onClick={onDismiss}
                      className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#EFE7DC] text-[#1A1714] px-6 text-sm font-semibold shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:bg-[#F7F1E8] active:scale-[0.98] transition"
                    >
                      <span>
                        Continue with Inspire+
                        {formattedPrice ? ` · ${formattedPrice}` : ''}
                      </span>
                    </Link>

                    <Link
                      href="/shop"
                      onClick={onDismiss}
                      className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/25 bg-white/5 hover:bg-white/15 px-6 text-sm font-medium text-white transition"
                    >
                      Get a Physical MyInspireTag
                    </Link>

                    <button
                      type="button"
                      onClick={onDismiss}
                      className="mt-2 cursor-pointer text-xs font-medium text-white/60 hover:text-white/90 transition"
                    >
                      Maybe later
                    </button>
                  </div>
                </>
              )}
            </motion.div>

            <div className="h-4" aria-hidden="true" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
