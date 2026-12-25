"use client";

import { useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  X,
  Smartphone,
  CalendarClock,
  UserCheck,
  Sparkles,
  ArrowRight,
  User,
} from "lucide-react";

const FEATURES = [
  {
    icon: Smartphone,
    title: "Tap to reveal today's quote",
    body: "Simply tap or scan your physical tag anytime, anywhere.",
  },
  {
    icon: CalendarClock,
    title: "Come back every 24 hours",
    body: "A new, handpicked quote is available each day.",
  },
  {
    icon: UserCheck,
    title: "Create an account to save and reflect",
    body: "Save your favorite quotes, build your collection, and continue across devices.",
  },
  {
    icon: Sparkles,
    title: "Inspire+ unlocks more categories",
    body: "Explore additional themes like wisdom, faith, courage, love, and more.",
  },
];

export default function HowItWorksModal({ isOpen, onClose }) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-it-works-heading"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="fixed inset-0 z-[100] overflow-y-auto overflow-x-hidden bg-[#07090f] text-white"
        >
          {/* Cinematic Night-Sky & Mountain Horizon Background */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 85% 42% at 65% 66%, rgba(235, 162, 88, 0.32) 0%, rgba(155, 86, 56, 0.2) 28%, rgba(22, 28, 46, 0.72) 58%, #07090f 100%)",
              }}
            />
            <div
              className="absolute inset-x-0 top-0 h-[50%] opacity-60"
              style={{
                backgroundImage:
                  "radial-gradient(1.2px 1.2px at 18% 14%, rgba(255,250,240,0.85) 50%, transparent 100%)," +
                  "radial-gradient(1px 1px at 36% 22%, rgba(255,250,240,0.65) 50%, transparent 100%)," +
                  "radial-gradient(1.4px 1.4px at 72% 16%, rgba(255,244,220,0.8) 50%, transparent 100%)," +
                  "radial-gradient(1px 1px at 84% 26%, rgba(255,250,240,0.7) 50%, transparent 100%)," +
                  "radial-gradient(1.2px 1.2px at 12% 32%, rgba(255,244,220,0.55) 50%, transparent 100%)",
              }}
            />
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMax slice"
              className="absolute inset-0 h-full w-full"
            >
              <path
                d="M0 645 L180 565 L370 605 L560 520 L760 580 L980 500 L1210 570 L1440 530 L1440 900 L0 900 Z"
                fill="#0d121f"
                opacity="0.9"
              />
              <path
                d="M0 700 L220 635 L460 675 L700 615 L960 670 L1220 610 L1440 660 L1440 900 L0 900 Z"
                fill="#070a12"
                opacity="0.97"
              />
            </svg>
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/80" />
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How It Works"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/45 backdrop-blur-md text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Main Centered Container */}
          <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-between px-6 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
            {/* Top Badge + Brand */}
            <div className="flex flex-col items-center text-center pt-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6C79C]/35 bg-black/40 backdrop-blur-md px-4 py-1 text-[10px] font-medium uppercase tracking-[0.22em] text-[#F3DEC0] mb-5">
                <Sparkles className="h-3 w-3 text-[#F3DEC0]" aria-hidden="true" />
                <span>Daily Inspiration</span>
              </div>

              <img
                src="/logo/MyInspireTag-White-Logo.png"
                alt="MyInspireTag"
                className="h-10 w-10 object-contain mb-1.5 drop-shadow-[0_2px_12px_rgba(230,199,156,0.3)]"
              />
              <span
                className="text-base tracking-wide text-white/95 mb-5"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
              >
                MyInspireTag
              </span>

              <h2
                id="how-it-works-heading"
                className="text-[30px] sm:text-[34px] font-normal leading-[1.15] tracking-tight text-white mb-3"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
              >
                Your tag unlocks
                <br />
                a fresh quote <em className="italic">every day.</em>
              </h2>

              <p className="text-xs sm:text-[13px] text-white/75 font-light leading-relaxed max-w-[320px]">
                Reveal today&apos;s inspiration now, then come back tomorrow or sign in anytime to continue your journey.
              </p>
            </div>

            {/* Four Explanatory Feature Sections */}
            <div className="w-full my-7 divide-y divide-white/12">
              {FEATURES.map(({ icon: IconComp, title, body }) => (
                <div key={title} className="flex items-start gap-4 py-4 first:pt-1 last:pb-1">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E6C79C]/40 bg-black/45 text-[#F3DEC0]">
                    <IconComp className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 text-left">
                    <h3
                      className="text-[15px] font-normal text-white leading-snug mb-0.5"
                      style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
                    >
                      {title}
                    </h3>
                    <p className="text-xs text-white/70 font-light leading-relaxed">
                      {body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom CTA Buttons */}
            <div className="flex w-full flex-col items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer inline-flex h-13 w-full items-center justify-between rounded-full bg-[#EFE7DC] text-[#1A1714] px-6 text-sm font-semibold shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:bg-[#F7F1E8] active:scale-[0.98] transition"
              >
                <Sparkles className="h-4 w-4 text-[#1A1714]" aria-hidden="true" />
                <span>Reveal Today&apos;s Quote</span>
                <ArrowRight className="h-4 w-4 text-[#1A1714]" aria-hidden="true" />
              </button>

              <Link
                href="/login"
                onClick={onClose}
                className="inline-flex h-12 w-full items-center justify-between rounded-full border border-[#E6C79C]/35 bg-black/45 backdrop-blur-md px-6 text-sm font-medium text-white hover:bg-white/10 active:scale-[0.98] transition"
              >
                <User className="h-4 w-4 text-white/80" aria-hidden="true" />
                <span>Create Account / Sign In</span>
                <ArrowRight className="h-4 w-4 text-white/80" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="mt-1.5 cursor-pointer text-xs text-white/65 underline underline-offset-4 hover:text-white transition"
              >
                Maybe later
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
