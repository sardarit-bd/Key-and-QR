'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  X,
  Heart,
  Shield,
  Leaf,
  Sun,
  Star,
  Flame,
  BookOpen,
  Compass,
  Clock,
  Crown,
} from 'lucide-react';
import {
  formatRemainingTime,
  getNextResetTimestamp,
} from '@/lib/utils/cooldown.utils';

function getCategoryLucideIcon(slugOrName) {
  const key = String(slugOrName || '').toLowerCase();
  if (key.includes('surprise')) return Sparkles;
  if (key.includes('wisdom')) return BookOpen;
  if (key.includes('love')) return Heart;
  if (key.includes('courage')) return Shield;
  if (key.includes('heal')) return Leaf;
  if (key.includes('faith')) return Sun;
  if (key.includes('gratitude')) return Star;
  if (key.includes('strength')) return Flame;
  if (key.includes('inspir')) return Sparkles;
  return Compass;
}

/**
 * Full-screen immersive Reveal Experience overlay.
 * Handles all authoritative eligibility states from backend dailyUsage:
 * - Lifetime digital trial exhausted (nextAvailableAt === null)
 * - Active free-user cooldown (live HH:MM:SS countdown from backend nextAvailableAt)
 * - Eligible free / physical-tag / premium reveal selection
 */
export default function RevealPromptOverlay({
  isOpen,
  selectedCategory,
  onSelectCategory,
  categories = [],
  isSubscriber = false,
  dailyUsage = null,
  hasCurrentQuote = true,
  isReceiving = false,
  onReveal,
  onClose,
  onCooldownExpired,
}) {
  const reduceMotion = useReducedMotion();

  const nextResetMs = useMemo(
    () => getNextResetTimestamp(dailyUsage),
    [dailyUsage]
  );

  const [remainingMs, setRemainingMs] = useState(() =>
    nextResetMs ? Math.max(0, nextResetMs - Date.now()) : 0
  );
  const expiredNotifiedRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Live countdown driven strictly by backend nextAvailableAt
  useEffect(() => {
    if (!isOpen || isSubscriber || !nextResetMs) {
      setRemainingMs(0);
      return;
    }

    const tick = () => {
      const left = Math.max(0, nextResetMs - Date.now());
      setRemainingMs(left);
      if (left === 0 && expiredNotifiedRef.current !== nextResetMs) {
        expiredNotifiedRef.current = nextResetMs;
        onCooldownExpired?.();
        return true;
      }
      return false;
    };

    if (tick()) return;
    const interval = setInterval(() => {
      if (tick()) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, isSubscriber, nextResetMs, onCooldownExpired]);

  // Authoritative eligibility states (never inferred from display counter alone)
  const isDigitalTrialExhausted = Boolean(
    !isSubscriber && dailyUsage?.isDigitalOnly && dailyUsage?.isTrialExhausted
  );
  const isFreeCooldownActive = Boolean(
    !isSubscriber &&
      !isDigitalTrialExhausted &&
      dailyUsage?.isLimitReached &&
      nextResetMs !== null &&
      remainingMs > 0
  );

  const formattedCountdown = useMemo(
    () => formatRemainingTime(remainingMs) || '00:00:00',
    [remainingMs]
  );

  const counterText = isSubscriber
    ? `${dailyUsage?.remainingToday ?? 3} of ${dailyUsage?.dailyLimit ?? 3} reveals remaining today`
    : dailyUsage?.isDigitalOnly
      ? `${dailyUsage?.digitalTrialRemaining ?? 0} of ${dailyUsage?.digitalTrialLimit ?? 3} free digital reveals remaining`
      : 'Reveal your next quote when you are ready.';

  const showCategoryGrid =
    !isDigitalTrialExhausted &&
    !isFreeCooldownActive &&
    isSubscriber &&
    Array.isArray(categories) &&
    categories.length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reveal-experience-heading"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#070b14] text-white"
        >
          {/* Immersive Nighttime Mountain & Lake Atmosphere with Warm Sunset Horizon Glow */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 85% 48% at 50% 62%, rgba(238, 156, 84, 0.34) 0%, rgba(168, 88, 62, 0.22) 28%, rgba(28, 36, 62, 0.75) 58%, #070b14 100%)',
              }}
            />
            <div
              className="absolute inset-x-0 top-0 h-[55%] opacity-55"
              style={{
                backgroundImage:
                  'radial-gradient(1.2px 1.2px at 14% 18%, rgba(255,250,240,0.85) 50%, transparent 100%),' +
                  'radial-gradient(1px 1px at 28% 12%, rgba(255,250,240,0.65) 50%, transparent 100%),' +
                  'radial-gradient(1.5px 1.5px at 44% 22%, rgba(255,244,220,0.75) 50%, transparent 100%),' +
                  'radial-gradient(1px 1px at 66% 14%, rgba(255,250,240,0.7) 50%, transparent 100%),' +
                  'radial-gradient(1.3px 1.3px at 82% 24%, rgba(255,244,220,0.8) 50%, transparent 100%),' +
                  'radial-gradient(1px 1px at 91% 11%, rgba(255,250,240,0.6) 50%, transparent 100%),' +
                  'radial-gradient(1px 1px at 9% 34%, rgba(255,250,240,0.5) 50%, transparent 100%),' +
                  'radial-gradient(1.2px 1.2px at 74% 33%, rgba(255,244,220,0.55) 50%, transparent 100%)',
              }}
            />
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMax slice"
              className="absolute inset-0 h-full w-full"
            >
              <defs>
                <linearGradient id="mitHorizonGlow" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#f5b873" stopOpacity="0.34" />
                  <stop offset="45%" stopColor="#c9744d" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#070b14" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="mitLakeReflect" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#f3b671" stopOpacity="0.24" />
                  <stop offset="35%" stopColor="#1b263b" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#050811" stopOpacity="0.96" />
                </linearGradient>
              </defs>
              <ellipse cx="720" cy="595" rx="520" ry="150" fill="url(#mitHorizonGlow)" />
              <path
                d="M0 630 L170 545 L330 585 L520 495 L700 560 L890 480 L1090 555 L1280 505 L1440 570 L1440 650 L0 650 Z"
                fill="#111829"
                opacity="0.88"
              />
              <path
                d="M0 660 L130 590 L290 632 L460 558 L645 628 L820 568 L1015 625 L1210 562 L1440 622 L1440 680 L0 680 Z"
                fill="#0b101d"
                opacity="0.96"
              />
              <rect x="0" y="655" width="1440" height="245" fill="url(#mitLakeReflect)" />
              <ellipse cx="720" cy="690" rx="220" ry="6" fill="#f6c788" opacity="0.22" />
              <ellipse cx="720" cy="722" rx="165" ry="4" fill="#f6c788" opacity="0.16" />
              <ellipse cx="720" cy="756" rx="110" ry="3" fill="#f6c788" opacity="0.11" />
              <ellipse cx="720" cy="792" rx="68" ry="2.5" fill="#f6c788" opacity="0.08" />
            </svg>
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/65" />
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reveal experience"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Main Centered Content */}
          <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col items-center justify-between px-5 sm:px-8 py-8 sm:py-12 pb-[max(2rem,env(safe-area-inset-bottom))]">
            {/* 1. Brand Header */}
            <div className="flex flex-col items-center gap-2 pt-1">
              <Image
                src="/logo/white-logo-1.png"
                alt="MyInspireTag"
                width={42}
                height={42}
                className="h-10 w-10 sm:h-11 sm:w-11 object-contain drop-shadow-[0_2px_12px_rgba(255,220,160,0.3)]"
                priority
              />
              <span
                className="text-lg sm:text-xl tracking-wide text-white/95"
                style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
              >
                MyInspireTag
              </span>
            </div>

            {/* 2. Centerpiece Content — switches cleanly by authoritative eligibility */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="my-auto flex w-full flex-col items-center py-8 sm:py-10 text-center"
            >
              {isDigitalTrialExhausted ? (
                <>
                  <h2
                    id="reveal-experience-heading"
                    className="text-3xl sm:text-5xl font-normal leading-[1.12] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] mb-3 sm:mb-4"
                    style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
                  >
                    You&apos;ve completed your 3 free reveals
                  </h2>
                  <p className="text-sm sm:text-base text-white/75 font-light tracking-wide max-w-md mb-8">
                    Continue receiving daily inspiration with MyInspireTag+ or connect a physical MyInspireTag for a daily tap-to-reveal experience.
                  </p>
                  <div className="flex w-full max-w-md sm:max-w-lg flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                    <Link
                      href="/dashboard/user/premium"
                      onClick={onClose}
                      className="inline-flex h-12 sm:h-14 w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f6d594] via-[#f1c27d] to-[#e5aa5b] px-7 text-sm sm:text-[15px] font-semibold text-[#16120c] shadow-[0_12px_36px_-8px_rgba(245,194,112,0.55)] hover:brightness-105 transition"
                    >
                      <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Upgrade to Premium</span>
                    </Link>
                    {hasCurrentQuote && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-12 sm:h-14 w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-7 text-sm sm:text-[15px] font-medium text-white hover:bg-white/15 hover:border-white/40 transition cursor-pointer"
                      >
                        <span>View Current Quote</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </>
              ) : isFreeCooldownActive ? (
                <>
                  <h2
                    id="reveal-experience-heading"
                    className="text-3xl sm:text-5xl font-normal leading-[1.12] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] mb-3 sm:mb-4"
                    style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
                  >
                    Your next inspiration is coming
                  </h2>
                  <p className="text-sm sm:text-base text-white/75 font-light tracking-wide max-w-md mb-7">
                    You&apos;ve completed your free reveals for today.
                  </p>

                  {/* Live Countdown Display */}
                  <div className="inline-flex items-center gap-3 rounded-2xl border border-amber-300/35 bg-black/45 backdrop-blur-xl px-7 py-4 shadow-[0_0_32px_rgba(245,194,112,0.18)] mb-3">
                    <Clock className="h-5 w-5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span className="font-mono text-3xl sm:text-4xl font-semibold tracking-widest text-amber-200">
                      {formattedCountdown}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-white/65 tracking-wide mb-8">
                    Time until your next free reveal
                  </p>

                  <div className="flex w-full max-w-md sm:max-w-lg flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                    <Link
                      href="/dashboard/user/premium"
                      onClick={onClose}
                      className="inline-flex h-12 sm:h-14 w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f6d594] via-[#f1c27d] to-[#e5aa5b] px-7 text-sm sm:text-[15px] font-semibold text-[#16120c] shadow-[0_12px_36px_-8px_rgba(245,194,112,0.55)] hover:brightness-105 transition"
                    >
                      <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Upgrade to Premium</span>
                    </Link>
                    {hasCurrentQuote && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-12 sm:h-14 w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-7 text-sm sm:text-[15px] font-medium text-white hover:bg-white/15 hover:border-white/40 transition cursor-pointer"
                      >
                        <span>View Current Quote</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h2
                    id="reveal-experience-heading"
                    className="text-3xl sm:text-5xl md:text-[54px] font-normal leading-[1.12] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] mb-3 sm:mb-4"
                    style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
                  >
                    Your inspiration is ready
                  </h2>

                  <p className="text-sm sm:text-base text-white/75 font-light tracking-wide max-w-md mb-7 sm:mb-9">
                    Choose a category or let us surprise you.
                  </p>

                  {showCategoryGrid && (
                    <div className="w-full max-w-2xl mb-6 sm:mb-7">
                      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
                        {(() => {
                          const isSelected = selectedCategory?.slug === 'surprise-me';
                          return (
                            <button
                              type="button"
                              onClick={() => onSelectCategory({ slug: 'surprise-me', name: 'Surprise Me' })}
                              className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 sm:px-6 sm:py-3.5 text-xs sm:text-sm font-medium border backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                                isSelected
                                  ? 'border-amber-300/85 bg-amber-300/20 text-white shadow-[0_0_26px_rgba(251,191,36,0.28)] ring-1 ring-amber-200/40'
                                  : 'border-white/18 bg-white/[0.08] text-white/85 hover:bg-white/[0.15] hover:border-white/35'
                              }`}
                            >
                              <Sparkles
                                className={`h-4 w-4 shrink-0 ${isSelected ? 'text-amber-300' : 'text-amber-200/80'}`}
                                aria-hidden="true"
                              />
                              <span className="truncate">Surprise Me</span>
                            </button>
                          );
                        })()}

                        {categories.map((cat, idx) => {
                          const isSelected = selectedCategory?.slug === cat.slug;
                          const IconComp = getCategoryLucideIcon(cat.slug || cat.name);
                          return (
                            <button
                              key={cat._id || cat.id || cat.slug || `cat-${idx}`}
                              type="button"
                              onClick={() => onSelectCategory(cat)}
                              className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 sm:px-6 sm:py-3.5 text-xs sm:text-sm font-medium border backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                                isSelected
                                  ? 'border-amber-300/85 bg-amber-300/20 text-white shadow-[0_0_26px_rgba(251,191,36,0.28)] ring-1 ring-amber-200/40'
                                  : 'border-white/18 bg-white/[0.08] text-white/85 hover:bg-white/[0.15] hover:border-white/35'
                              }`}
                            >
                              <IconComp
                                className={`h-4 w-4 shrink-0 ${isSelected ? 'text-amber-300' : 'text-white/75'}`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{cat.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <p className="text-xs sm:text-sm text-white/70 font-medium tracking-wide mb-7 sm:mb-8">
                    {counterText}
                  </p>

                  <div className="flex w-full max-w-md sm:max-w-lg flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                    <button
                      type="button"
                      disabled={isReceiving}
                      onClick={() => onReveal(selectedCategory)}
                      className="inline-flex h-12 sm:h-14 w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f6d594] via-[#f1c27d] to-[#e5aa5b] px-7 text-sm sm:text-[15px] font-semibold text-[#16120c] shadow-[0_12px_36px_-8px_rgba(245,194,112,0.55)] hover:brightness-105 active:scale-[0.98] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                    >
                      <span>{isReceiving ? 'Revealing...' : 'Reveal New Quote'}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>

                    {hasCurrentQuote && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-12 sm:h-14 w-full sm:w-auto sm:min-w-[220px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-7 text-sm sm:text-[15px] font-medium text-white hover:bg-white/15 hover:border-white/40 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                      >
                        <span>View Current Quote</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </motion.div>

            <div className="h-4 sm:h-6" aria-hidden="true" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
