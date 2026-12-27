'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import {
  SubmitQuoteHeader,
  QuoteWriter,
  AuthorInput,
  CategoryPills,
  SubmitSuccessState,
  CooldownNotice,
  SubmitQuoteSkeleton,
} from '@/components/dashboard/user/submit-quote';
import {
  useSubmitQuoteMutation,
  useSubmissionStatus,
  pendingQuoteKeys,
} from '@/hooks/pending-quote/usePendingQuote';
import { useQueryClient } from '@tanstack/react-query';
import { useQuoteCategories } from '@/hooks/category/useQuoteCategories';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/config/dashboard/engine/ThemeProvider';

const MAX_LENGTH = 500;

/**
 * Submit Quote Page — clean, focused, premium publishing experience.
 * Route: /dashboard/user/submit-quote
 *
 * Submission limits:
 * - FREE → 1 quote every 7 days (backend-enforced)
 * - MyInspire+ → 1 quote per day (backend-enforced)
 * When in cooldown, the form is replaced by a live countdown.
 */
export default function SubmitQuotePage() {
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [policyConfirmed, setPolicyConfirmed] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  const queryClient = useQueryClient();
  const { isInitialized } = useAuthStore();
  const { themeMode } = useTheme();
  const submitQuote = useSubmitQuoteMutation();
  const { data: quoteCategories = [], isLoading: isCategoriesLoading } = useQuoteCategories();
  const {
    data: status,
    isLoading: isStatusLoading,
    isPending: isStatusPending,
    refetch: refetchStatus,
  } = useSubmissionStatus();

  // Backend is the source of truth for eligibility.
  const isCheckingEligibility = isStatusLoading || (!status && isStatusPending) || !isInitialized;
  const canSubmit = status?.canSubmit !== false;
  const plan = status?.plan || 'free';
  const cooldownEndsAt = status?.cooldownEndsAt || null;

  // Default category — dynamically resolved from active categories sorted by sortOrder
  const defaultCategory = useMemo(() => {
    const active = (quoteCategories || [])
      .filter((cat) => cat && cat.isActive !== false)
      .sort((a, b) => {
        const orderA = typeof a.sortOrder === 'number' ? a.sortOrder : 9999;
        const orderB = typeof b.sortOrder === 'number' ? b.sortOrder : 9999;
        if (orderA !== orderB) return orderA - orderB;
        return (a.name || a.slug || '').localeCompare(b.name || b.slug || '');
      });
    return active[0]?.slug || active[0]?.name?.toLowerCase() || 'inspire';
  }, [quoteCategories]);

  // Set initial category once categories load if not explicitly set
  useEffect(() => {
    if (!category && defaultCategory) {
      setCategory(defaultCategory);
    }
  }, [defaultCategory, category]);

  // When the countdown hits zero, revalidate eligibility (no page refresh).
  const handleCooldownEnd = useCallback(() => {
    refetchStatus();
  }, [refetchStatus]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!canSubmit) {
        setError(null);
        refetchStatus();
        return;
      }
      if (text.trim().length < 3) {
        setError('Quote must be at least 3 characters');
        return;
      }
      if (text.trim().length > MAX_LENGTH) {
        setError(`Quote cannot exceed ${MAX_LENGTH} characters`);
        return;
      }
      if (!policyConfirmed) {
        setError(
          'Please confirm that your submission does not contain offensive language or profanity.'
        );
        return;
      }

      setError(null);
      try {
        await submitQuote.mutateAsync({
          text: text.trim(),
          category: category || defaultCategory,
          author: author.trim() || null,
          type: 'community',
        });
        setSubmitted(true);
        setText('');
        setAuthor('');
        setPolicyConfirmed(false);
        setCategory(defaultCategory);
      } catch (err) {
        // If the backend rejected with the cooldown code or 429, seamlessly
        // transition to the live cooldown countdown card instead of showing an alert.
        const isCooldown =
          err?.code === 'SUBMISSION_COOLDOWN_ACTIVE' ||
          err?.status === 429 ||
          err?.message?.toLowerCase().includes('cooldown') ||
          err?.message?.toLowerCase().includes('hour');

        if (isCooldown) {
          setError(null);
          if (err?.nextAllowedAt) {
            queryClient.setQueryData(pendingQuoteKeys.status(), (prev) => ({
              ...(prev || {}),
              canSubmit: false,
              cooldownEndsAt: err.nextAllowedAt,
              remainingMs: Math.max(new Date(err.nextAllowedAt).getTime() - Date.now(), 0),
            }));
          }
          refetchStatus();
          return;
        }
        setError(err?.message || 'Failed to submit quote');
      }
    },
    [text, author, category, policyConfirmed, submitQuote, defaultCategory, canSubmit, refetchStatus, queryClient]
  );

  // Success state — shows the live cooldown countdown; the submission form
  // stays locked until the cooldown expires (backend is the source of truth).
  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="min-h-screen bg-background"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-20 sm:pb-24">
          <SubmitQuoteHeader />
          <div className="mt-8 sm:mt-10">
            <SubmitSuccessState
              cooldownEndsAt={cooldownEndsAt}
              plan={plan}
              onCooldownEnd={handleCooldownEnd}
            />
          </div>
        </div>
      </motion.div>
    );
  }

  // Loading / verifying eligibility state — prevents FOUC
  if (isCheckingEligibility) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-20 sm:pb-24">
          <SubmitQuoteHeader />
          <div className="mx-auto mt-6 sm:mt-10 w-full max-w-2xl">
            <SubmitQuoteSkeleton />
          </div>
        </div>
      </div>
    );
  }

  // Cooldown state — show the live countdown instead of the form.
  if (!canSubmit) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="min-h-screen bg-background"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-20 sm:pb-24">
          <SubmitQuoteHeader />
          <div className="mx-auto mt-8 sm:mt-10 w-full max-w-md">
            <CooldownNotice
              cooldownEndsAt={cooldownEndsAt}
              plan={plan}
              onCooldownEnd={handleCooldownEnd}
            />
            <p className="mt-6 text-center text-[13px] leading-relaxed text-foreground-tertiary">
              Your submitted quote is under review. We&apos;ll notify you once
              it&apos;s approved.
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen bg-background text-foreground overflow-x-hidden transition-colors duration-200"
    >
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 sm:pb-28">
        {/* Top Navigation + Brand */}
        <div className="relative flex items-center justify-center mb-6 sm:mb-8">
          <Link
            href="/dashboard/user"
            aria-label="Back to Inspiration"
            className="absolute left-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground-secondary hover:bg-muted hover:text-foreground dark:border-white/20 dark:bg-white/5 dark:text-white/85 dark:hover:bg-white/10 dark:hover:text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft size={18} />
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={themeMode === 'light' ? '/logo/MyInspireTag-Logo.png' : '/logo/MyInspireTag-White-Logo.png'}
            alt="MyInspireTag"
            className="h-12 sm:h-14 w-auto object-contain"
          />
        </div>

        {/* Heading & Supporting Text */}
        <div className="text-center mb-7 sm:mb-8">
          <div className="flex justify-center mb-3">
            <Sparkles size={20} className="text-neutral-700 dark:text-[#F3DEC0]" />
          </div>
          <h1
            className="text-3xl sm:text-4xl font-normal tracking-tight text-foreground mb-2.5"
            style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}
          >
            Inspire Someone
          </h1>
          <p className="mx-auto max-w-md text-sm sm:text-[15px] text-foreground-secondary font-light leading-relaxed">
            Share a thought, a meaningful quote, or something life has taught you.
          </p>
        </div>

        {/* Centered writing column */}
        <div className="mx-auto w-full overflow-x-hidden">
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            {/* Quote textarea */}
            <QuoteWriter text={text} onChange={setText} />

            {/* Author input */}
            <AuthorInput author={author} onChange={setAuthor} />

            {/* Category selection */}
            <CategoryPills
              value={category || defaultCategory}
              onChange={setCategory}
              categories={quoteCategories}
            />

            {/* Required Policy Confirmation Checkbox */}
            <div className="rounded-xl border border-border bg-card dark:border-white/12 dark:bg-neutral-950/70 p-4 transition-colors hover:border-foreground/30 dark:hover:border-white/25">
              <div className="flex items-start gap-3.5">
                <input
                  id="policy-confirmation-checkbox"
                  type="checkbox"
                  required
                  checked={policyConfirmed}
                  onChange={(e) => {
                    setPolicyConfirmed(e.target.checked);
                    if (e.target.checked && error) setError(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border border-border dark:border-white/40 bg-transparent accent-neutral-900 dark:accent-[#EFE7DC] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="flex-1 text-xs sm:text-[13px] leading-relaxed text-foreground-secondary dark:text-neutral-200 font-light">
                  <label htmlFor="policy-confirmation-checkbox" className="cursor-pointer select-none">
                    I confirm that my submission does not contain offensive language or profanity and understand that misuse may result in account restrictions.
                  </label>{" "}
                  <button
                    type="button"
                    aria-expanded={showGuidelines}
                    aria-controls="submission-guidelines-disclosure"
                    onClick={() => setShowGuidelines((prev) => !prev)}
                    className="inline font-medium text-foreground underline underline-offset-2 hover:opacity-80 dark:text-[#EFE7DC] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
                  >
                    {showGuidelines ? "Show less" : "Read more"}
                  </button>
                </div>
              </div>

              {showGuidelines && (
                <div
                  id="submission-guidelines-disclosure"
                  className="mt-3 ml-8.5 rounded-lg border border-border/70 bg-muted/40 dark:border-white/10 dark:bg-white/5 p-3 text-xs leading-relaxed text-foreground-secondary dark:text-neutral-300 space-y-1.5"
                >
                  <p className="font-medium text-foreground dark:text-white">
                    Submission Review &amp; Confirmation
                  </p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>All contributions are reviewed before publication.</li>
                    <li>Submissions must not contain offensive language or profanity.</li>
                    <li>Misuse may result in account restrictions.</li>
                  </ul>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3.5 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            {/* Submit for Review Button */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={
                  !policyConfirmed ||
                  text.trim().length < 3 ||
                  text.trim().length > MAX_LENGTH ||
                  !canSubmit ||
                  submitQuote.isPending
                }
                className="inline-flex w-full h-12 items-center justify-center gap-2 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-[#EFE7DC] dark:hover:bg-[#F3DEC0] dark:text-[#1A1714] border border-neutral-900 dark:border-[#D6B98C]/60 text-sm sm:text-[15px] font-semibold shadow-sm dark:shadow-lg transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:bg-neutral-200 disabled:text-neutral-500 disabled:border-neutral-200 dark:disabled:bg-neutral-700/70 dark:disabled:text-neutral-300 dark:disabled:border-white/10 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {submitQuote.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <span>Submit for Review</span>
                )}
              </button>
            </div>

            {/* Supporting review note */}
            <p className="text-center text-xs sm:text-[13px] text-foreground-tertiary font-light">
              All contributions are reviewed before publication.
            </p>

            {/* Plan-aware limit helper & History link */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-3 border-t border-border dark:border-white/10 text-[12px] text-foreground-tertiary">
              <span>
                {plan === 'subscriber'
                  ? 'Inspire+ members can submit 1 quote per day.'
                  : 'Free members can submit 1 quote every 7 days.'}
              </span>
              <Link
                href="/dashboard/user/submit-quote/history"
                className="text-foreground dark:text-[#F3DEC0] hover:opacity-80 underline underline-offset-4 transition-opacity"
              >
                View Submission History
              </Link>
            </div>
          </form>
        </div>
      </div>
    </motion.div>
  );
}
