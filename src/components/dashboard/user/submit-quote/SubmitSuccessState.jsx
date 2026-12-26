'use client';

import { motion } from 'framer-motion';
import { Check, Clock, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useTheme } from '@/config/dashboard/engine/ThemeProvider';
import CooldownNotice from './CooldownNotice';

/**
 * Post-submission success state — respects global Light/Dark theme.
 */
export default function SubmitSuccessState({ cooldownEndsAt, plan, onCooldownEnd }) {
  const { themeMode } = useTheme();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="mx-auto w-full max-w-md rounded-2xl bg-card dark:bg-[#0B0B0B] border border-border dark:border-white/10 px-6 py-10 text-center text-foreground dark:text-white shadow-sm dark:shadow-2xl transition-colors duration-200"
    >
      {/* Brand Mark */}
      <div className="flex justify-center mb-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={themeMode === 'light' ? '/logo/MyInspireTag-Logo.png' : '/logo/MyInspireTag-White-Logo.png'}
          alt="MyInspireTag"
          className="h-12 sm:h-14 w-auto object-contain"
        />
      </div>

      {/* Minimal Checkmark Icon */}
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-neutral-900/80 dark:border-[#EFE7DC]/85 bg-neutral-100 dark:bg-white/5 text-neutral-900 dark:text-[#EFE7DC]">
        <Check className="h-8 w-8" strokeWidth={2.2} />
      </div>

      <h2
        className="mt-7 text-3xl sm:text-4xl font-normal tracking-tight text-foreground dark:text-white leading-tight"
        style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
      >
        Thank you for inspiring others.
      </h2>

      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-foreground-secondary dark:text-neutral-300 font-light">
        Your words may become the inspiration someone needs tomorrow.
      </p>

      {/* Pending review status indicator */}
      <div className="mx-auto mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-border dark:border-white/20 bg-muted/60 dark:bg-white/5 px-4 py-2 text-xs font-medium text-foreground-secondary dark:text-neutral-200">
        <Clock size={14} className="text-neutral-600 dark:text-[#E6C79C] shrink-0" />
        <span>Your contribution is awaiting review.</span>
      </div>

      {/* Primary CTA: Back to Inspiration */}
      <div className="mt-8 flex flex-col items-center gap-3">
        <Link
          href="/dashboard/user"
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-[#EFE7DC] dark:hover:bg-[#F3DEC0] dark:text-[#1A1714] border border-neutral-900 dark:border-[#D6B98C]/60 px-6 py-3.5 text-sm font-semibold shadow-sm dark:shadow-lg transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Back to Inspiration</span>
          <ArrowRight size={16} />
        </Link>

        <Link
          href="/dashboard/user/submit-quote/history"
          className="inline-flex items-center justify-center rounded-full px-5 py-2 text-xs font-medium text-foreground-tertiary hover:text-foreground transition-colors"
        >
          View Submission History
        </Link>
      </div>

      {/* Live cooldown countdown — preserved */}
      {cooldownEndsAt && (
        <div className="mt-6">
          <CooldownNotice
            cooldownEndsAt={cooldownEndsAt}
            plan={plan}
            onCooldownEnd={onCooldownEnd}
          />
        </div>
      )}
    </motion.div>
  );
}
