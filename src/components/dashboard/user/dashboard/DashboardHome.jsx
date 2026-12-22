'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Tag, ShoppingBag, ArrowRight, Sparkles, Info, Gift, CheckCircle2, ExternalLink, X } from "lucide-react";
import dynamic from 'next/dynamic';
import WelcomeCard from './WelcomeCard';
import LatestInspirationCard from './LatestInspirationCard';
import CategorySection from './CategorySection';
import InspirationStreak from './InspirationStreak';
import YourStats from './YourStats';
import { useReceiveQuoteMutation, useReadAgainMutation } from '@/hooks/received-quote/useReceivedQuote';
import { useInvalidateDashboard } from '@/hooks/dashboard/useDashboardOverview';
import useShareQuote from "@/hooks/useShareQuote";
import RevealTransition from "@/components/public/quote/RevealTransition";
import { resolveLiveDailyUsage, getNextResetTimestamp } from '@/lib/utils/cooldown.utils';
import toast from 'react-hot-toast';

const ReceiveOverlay = dynamic(() => import('./ReceiveOverlay'), { ssr: false });
const ShareQuoteModal = dynamic(() => import('@/components/public/quote/ShareQuoteModal'), { ssr: false });
const HowItWorksModal = dynamic(() => import('@/components/public/quote/HowItWorksModal'), { ssr: false });

/**
 * User Dashboard — redesigned hierarchy:
 * 1. Greeting (editorial, no card)
 * 2. Today's Quote (PRIMARY FOCUS, full-width)
 * 3. Explore Categories (compact card row)
 * 4. Your Library (two compact cards)
 * 5. Inspiration Streak (full-width clean card)
 * 6. Compact Stats (inline row)
 *
 * The quote is the hero. Everything else supports it.
 */
export default function DashboardHome({
  greeting,
  latestInspiration,
  streak,
  statistics,
  categories,
  ownedTags = [],
  user,
  subscription,
  dailyUsage,
}) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const searchParams = useSearchParams();
  const receiveQuote = useReceiveQuoteMutation();
  const readAgain = useReadAgainMutation();
  const invalidateDashboard = useInvalidateDashboard();
  const { isShareOpen, shareData, closeShare, shareQuote } = useShareQuote();

  const overlayCategoryRef = useRef(null);
  // Track whether the ?action=inspire trigger has already fired for this URL
  // to prevent double-fire during StrictMode double-invocations.
  const actionFiredRef = useRef(false);
  const revealTimerRef = useRef(null);
  const closeOverlayTimerRef = useRef(null);
  const lastExpiredResetRef = useRef(null);
  const [cooldownNowMs, setCooldownNowMs] = useState(() => Date.now());

  const effectiveDailyUsage = useMemo(
    () => resolveLiveDailyUsage(dailyUsage, cooldownNowMs),
    [dailyUsage, cooldownNowMs]
  );

  const dailyUsageRef = useRef(effectiveDailyUsage);
  dailyUsageRef.current = effectiveDailyUsage;

  // Automatically re-enable "Receive Inspiration" and refresh dashboard when 24h cooldown expires
  useEffect(() => {
    if (!dailyUsage?.isLimitReached) return;
    if (dailyUsage?.isDigitalOnly && dailyUsage?.isTrialExhausted) return;

    const nextMs = getNextResetTimestamp(dailyUsage);
    if (!nextMs) return;

    const now = Date.now();
    if (now >= nextMs) {
      setCooldownNowMs(now);
      if (lastExpiredResetRef.current !== nextMs) {
        lastExpiredResetRef.current = nextMs;
        invalidateDashboard();
      }
      return;
    }

    const delayMs = Math.min(nextMs - now + 100, 2147483647);
    const timer = setTimeout(() => {
      setCooldownNowMs(Date.now());
      if (lastExpiredResetRef.current !== nextMs) {
        lastExpiredResetRef.current = nextMs;
        invalidateDashboard();
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [dailyUsage, invalidateDashboard]);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      if (closeOverlayTimerRef.current) clearTimeout(closeOverlayTimerRef.current);
    };
  }, []);

  const [revealState, setRevealState] = useState(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [hasOpenedOverlay, setHasOpenedOverlay] = useState(false);
  const [hasOpenedShare, setHasOpenedShare] = useState(false);
  const [activeInspiration, setActiveInspiration] = useState(latestInspiration);

  useEffect(() => {
    if (isOverlayOpen && revealState !== null) setHasOpenedOverlay(true);
  }, [isOverlayOpen, revealState]);

  useEffect(() => {
    if (isShareOpen) setHasOpenedShare(true);
  }, [isShareOpen]);

  // Consume pending quote saved during scan-page authentication
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const savedQuoteStr = localStorage.getItem("pending_dashboard_quote");
      if (savedQuoteStr) {
        // Immediately clean up from localStorage so it never leaks or gets stuck
        localStorage.removeItem("pending_dashboard_quote");

        const parsed = JSON.parse(savedQuoteStr);
        // Do not display if marked as already owned by another user
        if (parsed?.isAlreadyOwned) {
          return;
        }

        const isRecent = parsed.timestamp && Date.now() - parsed.timestamp < 24 * 60 * 60 * 1000;

        if (isRecent && (parsed.text || parsed.quote || parsed.renderedImages || parsed.editorData)) {
          const categorySlug =
            typeof parsed.category === "string" ? parsed.category.toLowerCase() : parsed.category?.slug || "faith";
          const categoryName =
            typeof parsed.category === "string" ? parsed.category : parsed.category?.name || "Faith";

          const preservedInspiration = {
            hasReceivedQuote: true,
            id: parsed.receivedQuoteId || parsed._id || null,
            quoteId: parsed.quoteId || parsed._id || null,
            receivedQuoteId: parsed.receivedQuoteId || null,
            text: parsed.text || parsed.quote || "",
            previewText: parsed.text || parsed.quote || "",
            author: parsed.author || "MyInspireTag",
            image: parsed.image || null,
            renderedImages: parsed.renderedImages || null,
            theme: parsed.theme || null,
            editorData: parsed.editorData || null,
            category: { name: categoryName, slug: categorySlug },
            receivedAt: parsed.timestamp ? new Date(parsed.timestamp).toISOString() : new Date().toISOString(),
            favorite: false,
            favoriteId: null,
            dailyUsage: dailyUsageRef.current || null,
            isPreviewOnly: true,
            isGift: Boolean(parsed.isGift || parsed.isPersonalGift || parsed.giftDedication),
            isPersonalGift: Boolean(parsed.isPersonalGift),
            giftDedication: parsed.giftDedication || null,
            giftSenderName: parsed.giftSenderName || null,
            orderId: parsed.orderId || parsed.giftOrderId || null,
          };
          setActiveInspiration((current) => current?.hasReceivedQuote ? current : preservedInspiration);
        }
      }
    } catch (err) {
      console.error("Failed to restore pending scanned quote in dashboard:", err);
    }
  }, []);

  // Sync if latestInspiration is updated from server
  useEffect(() => {
    if (latestInspiration?.hasReceivedQuote) {
      setActiveInspiration(latestInspiration);
    }
  }, [latestInspiration]);

  const currentInspiration = useMemo(() => {
    const base = activeInspiration || latestInspiration;
    if (!base) return null;
    return {
      ...base,
      dailyUsage: effectiveDailyUsage || base.dailyUsage,
    };
  }, [activeInspiration, latestInspiration, effectiveDailyUsage]);
  const hasReceivedQuote = Boolean(
    currentInspiration?.hasReceivedQuote ||
    currentInspiration?.text ||
    currentInspiration?.renderedImages ||
    currentInspiration?.editorData
  );

  const flattenQuotePayload = useCallback((payload) => {
    const q = payload?.quote || payload || {};
    return {
      _id: q._id,
      receivedQuoteId: payload?.receivedQuoteId || payload?._id,
      text: q.text,
      author: q.author || 'MyInspireTag',
      description: q.description || null,
      image: q.image || null,
      theme: q.theme || null,
      editorData: q.editorData || payload?.editorData || null,
      renderedImages: q.renderedImages || payload?.renderedImages || null,
      category: payload?.category || null,
      receivedAt: payload?.receivedAt || null,
      favorite: !!payload?.favorite,
      favoriteId: payload?.favoriteId || null,
      isGift: Boolean(q.isGift || q.isPersonalGift || payload?.isGift || payload?.source === 'personal'),
      isPersonalGift: Boolean(q.isPersonalGift || payload?.isPersonalGift),
      giftDedication: q.giftDedication || payload?.giftDedication || null,
      giftSenderName: q.giftSenderName || payload?.giftSenderName || q.author || null,
      orderId: q.orderId || payload?.orderId || payload?.order || null,
    };
  }, []);

  const isSubscriber = useMemo(() => {
    return Boolean(
      subscription?.isPremium ||
      subscription?.plan === 'subscriber' ||
      subscription?.status === 'active' ||
      dailyUsage?.plan === 'subscriber' ||
      user?.isPremium === true ||
      user?.premium === true ||
      user?.subscriptionTier === 'subscriber' ||
      user?.plan === 'premium' ||
      user?.plan === 'subscriber' ||
      user?.role === 'admin' ||
      user?.role === 'moderator'
    );
  }, [subscription, dailyUsage, user]);

  const [pendingRevealCategory, setPendingRevealCategory] = useState(null);
  const [showRevealTransition, setShowRevealTransition] = useState(false);
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  // Close the 3-free-reveals modal on Escape key
  useEffect(() => {
    if (!showTrialModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowTrialModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTrialModal]);

  // Selecting a category or tapping Inspire opens an explicit Reveal prompt
  // and NEVER consumes a reveal until the user explicitly presses "Reveal New Quote".
  const handleSelectCategory = useCallback((category) => {
    const isExclusive = Boolean(
      category?.isSubscriberOnly ||
      category?.isPremium ||
      category?.isExclusive ||
      category?.tier === 'premium'
    );

    if (isExclusive && !isSubscriber) {
      router.push('/dashboard/user/premium');
      return;
    }

    const liveUsage = resolveLiveDailyUsage(dailyUsage, Date.now());

    if (liveUsage?.isDigitalOnly && liveUsage?.isTrialExhausted) {
      setShowTrialModal(true);
      return;
    }

    if (liveUsage?.isLimitReached) {
      const msg = liveUsage.formattedRemaining
        ? `Your next quote will be available in ${liveUsage.formattedRemaining} ✨`
        : 'Your next quote will be available after 24 hours ✨';
      toast(msg, {
        id: 'daily-limit-reached-toast',
        icon: '✨',
        style: { background: '#1e1e2e', color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.1)' },
      });
      return;
    }

    setPendingRevealCategory(category || { slug: 'inspiration', name: 'Inspiration' });
  }, [dailyUsage, isSubscriber, router]);

  // Explicit "Reveal New Quote" action — runs 2.35s MyInspireTagLoader animation & consumes 1 reveal
  const executeExplicitReveal = useCallback((categoryObj) => {
    if (receiveQuote.isPending || showRevealTransition) return;
    const target = categoryObj || pendingRevealCategory || { slug: 'inspiration', name: 'Inspiration' };
    setPendingRevealCategory(null);
    overlayCategoryRef.current = target?.name || 'Inspiration';
    setShowRevealTransition(true);
    const animStart = Date.now();

    receiveQuote.mutate(target?.slug || 'inspiration', {
      onSuccess: (quote) => {
        const flattened = flattenQuotePayload(quote);
        const formattedInspiration = {
          hasReceivedQuote: true,
          id: flattened.receivedQuoteId || flattened._id,
          quoteId: flattened._id,
          receivedQuoteId: flattened.receivedQuoteId || flattened._id,
          text: flattened.text || '',
          previewText: flattened.text || '',
          author: flattened.author || 'MyInspireTag',
          image: flattened.image || null,
          renderedImages: flattened.renderedImages || null,
          theme: flattened.theme || null,
          editorData: flattened.editorData || null,
          category: flattened.category || { name: target?.name || 'Inspiration', slug: target?.slug || 'inspiration' },
          receivedAt: flattened.receivedAt || new Date().toISOString(),
          favorite: flattened.favorite || false,
          favoriteId: flattened.favoriteId || null,
          dailyUsage: effectiveDailyUsage || null,
        };
        setActiveInspiration(formattedInspiration);
        const remainingDelay = Math.max(0, 2350 - (Date.now() - animStart));
        if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
        revealTimerRef.current = setTimeout(() => {
          setShowRevealTransition(false);
          setRevealState({ quote: flattened });
          setIsOverlayOpen(true);
        }, remainingDelay);
      },
      onError: (err) => {
        if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
        setShowRevealTransition(false);
        setIsOverlayOpen(false);
        setRevealState(null);
        if (err?.response?.data?.code === 'DIGITAL_TRIAL_EXHAUSTED') {
          setShowTrialModal(true);
        }
      },
    });
  }, [pendingRevealCategory, effectiveDailyUsage, receiveQuote, showRevealTransition, flattenQuotePayload]);

  const handleReceiveFirst = useCallback(() => {
    handleSelectCategory({ slug: 'inspiration', name: 'Inspiration' });
  }, [handleSelectCategory]);

  // Consume ?action=inspire from the BottomTabBar Inspire tap or category reveal buttons.
  // Fire once, then replace the URL to remove the param so it doesn't
  // re-trigger on subsequent renders or browser back navigation.
  useEffect(() => {
    if (searchParams?.get('action') === 'inspire' && !actionFiredRef.current) {
      actionFiredRef.current = true;
      const targetCategory = searchParams?.get('category');
      if (targetCategory && Array.isArray(categories)) {
        const found = categories.find(
          (c) =>
            (c.slug || '').toLowerCase() === targetCategory.toLowerCase() ||
            (c.name || '').toLowerCase() === targetCategory.toLowerCase()
        );
        if (found) {
          handleSelectCategory(found);
          router.replace('/dashboard/user');
          return;
        }
      }
      handleReceiveFirst();
      // Strip the query param cleanly without adding a history entry.
      router.replace('/dashboard/user');
    }
    // Reset the guard whenever the param disappears (e.g. user navigates away and back)
    if (searchParams?.get('action') !== 'inspire') {
      actionFiredRef.current = false;
    }
  }, [searchParams, handleReceiveFirst, handleSelectCategory, categories, router]);

  const handleReadAgain = (receivedQuoteId) => {
    readAgain.mutate(receivedQuoteId, {
      onSuccess: (data) => {
        const flattened = flattenQuotePayload(data);
        overlayCategoryRef.current = data?.category?.name || 'Inspiration';
        const formattedInspiration = {
          hasReceivedQuote: true,
          id: flattened.receivedQuoteId || flattened._id,
          quoteId: flattened._id,
          receivedQuoteId: flattened.receivedQuoteId || flattened._id,
          text: flattened.text || '',
          previewText: flattened.text || '',
          author: flattened.author || 'MyInspireTag',
          image: flattened.image || null,
          renderedImages: flattened.renderedImages || null,
          theme: flattened.theme || null,
          editorData: flattened.editorData || null,
          category: flattened.category || { name: data?.category?.name || 'Inspiration', slug: data?.category?.slug || 'inspire' },
          receivedAt: flattened.receivedAt || new Date().toISOString(),
          favorite: flattened.favorite || false,
          favoriteId: flattened.favoriteId || null,
          dailyUsage: dailyUsage || null,
          isGift: flattened.isGift,
          isPersonalGift: flattened.isPersonalGift,
          giftDedication: flattened.giftDedication,
          giftSenderName: flattened.giftSenderName,
          orderId: flattened.orderId,
        };
        // Synchronize main dashboard quote state
        setActiveInspiration(formattedInspiration);
        setRevealState({ quote: flattened });
        setIsOverlayOpen(true);
      },
    });
  };

  const handleCloseOverlay = () => {
    setIsOverlayOpen(false);
    if (closeOverlayTimerRef.current) clearTimeout(closeOverlayTimerRef.current);
    closeOverlayTimerRef.current = setTimeout(() => setRevealState(null), 200);
  };

  const handleShare = () => {
    if (currentInspiration) {
      shareQuote(currentInspiration);
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 md:px-8 lg:px-10 py-6 sm:py-8 md:py-10 space-y-6 sm:space-y-8 md:space-y-10 overflow-y-auto overflow-x-hidden"
    >
      {/* Top utility action (Greeting moved to unified Top Header) */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => setShowHowItWorks(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-medium text-foreground-secondary hover:text-foreground hover:bg-muted transition cursor-pointer"
          aria-label="How MyInspireTag works"
        >
          <Info className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">How It Works</span>
        </button>
      </div>

      {/* 2. Today's Quote — PRIMARY FOCUS */}
      {hasReceivedQuote ? (
        <LatestInspirationCard
          inspiration={currentInspiration}
          onInspire={handleReceiveFirst}
          onShare={handleShare}
          onReadAgain={() => {
            const targetId = currentInspiration?.receivedQuoteId || currentInspiration?.id;
            if (targetId) handleReadAgain(targetId);
          }}
          isReceiving={receiveQuote.isPending}
          isMuted={isOverlayOpen}
          disableAutoplay={isOverlayOpen}
        />
      ) : (
        <WelcomeCard
          userName={user?.name}
          onReceive={handleReceiveFirst}
          isReceiving={receiveQuote.isPending}
        />
      )}

      {/* Physical Tag Ownership Summary OR Empty Onboarding Banner */}
      {statistics?.hasAssignedTags || (Array.isArray(ownedTags) && ownedTags.length > 0) ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full bg-white dark:bg-[#0c121e]/80 border border-neutral-100 dark:border-neutral-800/80 shadow-sm rounded-xl p-4 sm:p-6 transition-colors space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-md sm:rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-neutral-100 leading-snug">
                    {(statistics?.assignedTagsCount || ownedTags.length) === 1
                      ? "Your MyInspireTag"
                      : "Your MyInspireTags"}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                    <CheckCircle2 className="w-3 h-3" />
                    {statistics?.assignedTagsCount || ownedTags.length} Active
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Tap or scan any of your connected physical tags to reveal daily inspiration.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/user/my-qr"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/60 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-4 py-2 text-xs sm:text-[13px] font-semibold text-neutral-800 dark:text-neutral-200 transition-colors shrink-0 w-full sm:w-auto"
            >
              <span>Manage Tags</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {Array.isArray(ownedTags) && ownedTags.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
              {ownedTags.slice(0, 6).map((tag, idx) => (
                <Link
                  key={tag.id || tag._id || tag.tagCode || `tag-${idx}`}
                  href={`/t/${encodeURIComponent(tag.tagCode)}`}
                  className="group flex items-center justify-between gap-3 rounded-md border border-neutral-150 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 hover:border-amber-300/70 dark:hover:border-amber-700/60 px-3.5 py-2.5 transition-all"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs sm:text-[13px] font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {tag.tagCode}
                      </span>
                      {tag.isClaimedGift && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 shrink-0">
                          <Gift className="w-2.5 h-2.5" />
                          Gift
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 capitalize">
                      {tag.status || "active"}
                      {tag.defaultCategory ? ` · ${tag.defaultCategory}` : ""}
                    </p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-neutral-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 shrink-0 transition-colors" />
                </Link>
              ))}
            </div>
          )}

          {ownedTags.length > 6 && (
            <div className="pt-1 text-right">
              <Link
                href="/dashboard/user/my-qr"
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
              >
                View all {ownedTags.length} connected tags →
              </Link>
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-sm transition-colors"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Tag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                    No Tag Assigned Yet
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground-tertiary">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500/80" />
                    Not connected
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-foreground-secondary mt-0.5">
                  Your MyInspireTag is not connected yet.
                </p>
              </div>
            </div>

            <Link
              href="/shop"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-accent-foreground transition-all duration-200 hover:brightness-105 active:scale-[0.97] shrink-0 w-full sm:w-auto shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Order MyInspireTag</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {statistics?.pendingGiftOrdersCount > 0 && (
            <div className="mt-3 pt-3 border-t border-border/60 flex items-start gap-2 text-xs text-foreground-secondary leading-relaxed">
              <Gift className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                You have {statistics.pendingGiftOrdersCount} gift{" "}
                {statistics.pendingGiftOrdersCount === 1 ? "order" : "orders"} awaiting recipient claim. Gift tags appear in the recipient&apos;s account once claimed.
              </span>
            </div>
          )}
        </motion.div>
      )}

      {/* 3. Explore Categories */}
      <CategorySection
        categories={categories}
        onSelectCategory={handleSelectCategory}
        disabled={receiveQuote.isPending}
        isSubscriber={isSubscriber}
      />

      {/* 4. Inspiration Streak — full-width */}
      <InspirationStreak streak={streak} />

      {/* Category receive → loading → reveal overlay (lazy-loaded on first open) */}
      {(hasOpenedOverlay || (isOverlayOpen && revealState !== null)) && (
        <ReceiveOverlay
          isOpen={isOverlayOpen && revealState !== null}
          quote={revealState?.quote || null}
          categoryName={overlayCategoryRef.current}
          onClose={handleCloseOverlay}
        />
      )}

      {/* Unified Share Quote Modal (lazy-loaded on first open) */}
      {(hasOpenedShare || isShareOpen) && (
        <ShareQuoteModal
          isOpen={isShareOpen}
          onClose={closeShare}
          quoteData={shareData}
        />
      )}

      {/* Branded ~2s Reveal Transition */}
      <RevealTransition isVisible={showRevealTransition} message="A moment for you" />

      {/* Explicit Reveal Prompt (never auto-consumes on Inspire / Category tap) */}
      {pendingRevealCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setPendingRevealCategory(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-foreground mb-1">
              Your inspiration is ready
            </h3>
            <p className="text-xs text-foreground-secondary mb-4">
              {isSubscriber
                ? `${dailyUsage?.remainingToday ?? 3} of ${dailyUsage?.dailyLimit ?? 3} reveals remaining today`
                : dailyUsage?.isDigitalOnly
                  ? `${dailyUsage?.digitalTrialRemaining ?? 0} of ${dailyUsage?.digitalTrialLimit ?? 3} free digital reveals remaining`
                  : 'Reveal your next quote when you are ready.'}
            </p>

            {isSubscriber && Array.isArray(categories) && categories.length > 0 && (
              <div className="mb-5">
                <p className="text-[11px] font-medium text-foreground-secondary uppercase tracking-wider mb-2">
                  Choose Category or Surprise Me
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingRevealCategory({ slug: 'surprise-me', name: 'Surprise Me' })}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      pendingRevealCategory?.slug === 'surprise-me'
                        ? 'bg-foreground text-background border-foreground'
                        : 'bg-muted/50 text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    Surprise Me
                  </button>
                  {categories.map((cat, idx) => (
                    <button
                      key={cat._id || cat.id || cat.slug || `cat-${idx}`}
                      type="button"
                      onClick={() => setPendingRevealCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                        pendingRevealCategory?.slug === cat.slug
                          ? 'bg-foreground text-background border-foreground'
                          : 'bg-muted/50 text-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => executeExplicitReveal(pendingRevealCategory)}
                className="flex-1 h-11 rounded-md bg-foreground text-background text-xs sm:text-sm font-semibold hover:opacity-90 transition cursor-pointer"
              >
                Reveal New Quote
              </button>
              <button
                type="button"
                onClick={() => setPendingRevealCategory(null)}
                className="h-11 px-4 rounded-md border border-border bg-background text-xs sm:text-sm font-medium text-foreground-secondary hover:text-foreground transition cursor-pointer"
              >
                View Current Quote
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Trial Exhausted Modal (Continue with MyInspireTag+ or Get a Physical Tag) */}
      {showTrialModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="trial-exhausted-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowTrialModal(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowTrialModal(false)}
              aria-label="Close modal"
              className="absolute top-3.5 right-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground-secondary hover:text-foreground hover:bg-muted transition cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <h3
              id="trial-exhausted-modal-title"
              className="pr-8 text-lg font-semibold text-foreground mb-2"
            >
              You&apos;ve completed your 3 free reveals
            </h3>
            <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed mb-5">
              Continue receiving daily inspiration with MyInspireTag+ or connect a physical MyInspireTag for a daily tap-to-reveal experience.
            </p>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/dashboard/user/premium"
                onClick={() => setShowTrialModal(false)}
                className="flex h-11 items-center justify-center rounded-md bg-foreground text-background text-xs sm:text-sm font-semibold hover:opacity-90 transition"
              >
                Continue with MyInspireTag+
              </Link>
              <Link
                href="/shop"
                onClick={() => setShowTrialModal(false)}
                className="flex h-11 items-center justify-center rounded-md border border-border bg-background text-xs sm:text-sm font-semibold text-foreground hover:bg-muted transition"
              >
                Get a Physical Tag
              </Link>
            </div>
          </div>
        </div>
      )}

      {showHowItWorks && (
        <HowItWorksModal isOpen={showHowItWorks} onClose={() => setShowHowItWorks(false)} />
      )}
    </motion.div>
  );
}