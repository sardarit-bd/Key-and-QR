'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Tag, ShoppingBag, ArrowRight, Sparkles, Info, Gift, CheckCircle2, ExternalLink } from "lucide-react";
import dynamic from 'next/dynamic';
import WelcomeCard from './WelcomeCard';
import LatestInspirationCard from './LatestInspirationCard';
import CategorySection from './CategorySection';
import LibrarySection from './LibrarySection';
import InspirationStreak from './InspirationStreak';
import YourStats from './YourStats';
import { useReceiveQuoteMutation, useReadAgainMutation } from '@/hooks/received-quote/useReceivedQuote';
import useShareQuote from "@/hooks/useShareQuote";
import RevealTransition from "@/components/public/quote/RevealTransition";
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
  const { isShareOpen, shareData, closeShare, shareQuote } = useShareQuote();

  const overlayCategoryRef = useRef(null);
  // Track whether the ?action=inspire trigger has already fired for this URL
  // to prevent double-fire during StrictMode double-invocations.
  const actionFiredRef = useRef(false);
  const revealTimerRef = useRef(null);
  const closeOverlayTimerRef = useRef(null);
  const dailyUsageRef = useRef(dailyUsage);
  dailyUsageRef.current = dailyUsage;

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
      dailyUsage: dailyUsage || base.dailyUsage,
    };
  }, [activeInspiration, latestInspiration, dailyUsage]);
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

    if (dailyUsage?.isDigitalOnly && dailyUsage?.isTrialExhausted) {
      setShowTrialModal(true);
      return;
    }

    if (dailyUsage?.isLimitReached) {
      toast('Your next quote will be available after 24 hours ✨', {
        id: 'daily-limit-reached-toast',
        icon: '✨',
        style: { background: '#1e1e2e', color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.1)' },
      });
      return;
    }

    setPendingRevealCategory(category || { slug: 'inspiration', name: 'Inspiration' });
  }, [dailyUsage, isSubscriber, router]);

  // Explicit "Reveal New Quote" action — runs ~2s branded transition & consumes 1 reveal
  const executeExplicitReveal = useCallback((categoryObj) => {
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
          dailyUsage: dailyUsage || null,
        };
        setActiveInspiration(formattedInspiration);
        const remainingDelay = Math.max(0, 1900 - (Date.now() - animStart));
        if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
        revealTimerRef.current = setTimeout(() => {
          setShowRevealTransition(false);
          setRevealState({ quote: flattened });
          setIsOverlayOpen(true);
        }, remainingDelay);
      },
      onError: (err) => {
        setShowRevealTransition(false);
        setIsOverlayOpen(false);
        setRevealState(null);
        if (err?.response?.data?.code === 'DIGITAL_TRIAL_EXHAUSTED') {
          setShowTrialModal(true);
        }
      },
    });
  }, [pendingRevealCategory, dailyUsage, receiveQuote, flattenQuotePayload]);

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

  const savedCount = statistics?.favorites ?? 0;
  const recentCount = statistics?.totalQuotes ?? 0;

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
          className="w-full bg-white dark:bg-[#0c121e]/80 border border-neutral-100 dark:border-neutral-800/80 shadow-sm rounded-2xl sm:rounded-3xl p-4 sm:p-6 transition-colors space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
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
                  className="group flex items-center justify-between gap-3 rounded-xl border border-neutral-150 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 hover:border-amber-300/70 dark:hover:border-amber-700/60 px-3.5 py-2.5 transition-all"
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
          className="w-full bg-white dark:bg-[#0c121e]/80 border border-neutral-100 dark:border-neutral-800/80 shadow-sm rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6 transition-colors"
        >
          <div className="w-full flex-1 min-w-0">
            {/* Header: Icon, Title & Badge */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <Tag className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base sm:text-lg md:text-xl font-bold text-neutral-900 dark:text-neutral-100 leading-snug">
                      No Tag Assigned Yet
                    </h3>
                    <span className="hidden sm:inline-flex shrink-0 text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/30">
                      Get Started
                    </span>
                  </div>
                  <p className="hidden sm:block text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed mt-1 max-w-2xl">
                    You can browse quotes and save favorites right here! To experience daily tap-to-reveal on a physical NFC/QR medallion, order your MyInspireTag.
                  </p>
                  {statistics?.pendingGiftOrdersCount > 0 && (
                    <p className="text-xs text-amber-700 dark:text-amber-400 mt-1.5 flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        You have {statistics.pendingGiftOrdersCount} gift{" "}
                        {statistics.pendingGiftOrdersCount === 1 ? "order" : "orders"} awaiting recipient claim. Gift tags appear in the recipient&apos;s account once claimed.
                      </span>
                    </p>
                  )}
                </div>
              </div>
              <span className="sm:hidden shrink-0 text-[10.5px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/30">
                Get Started
              </span>
            </div>

            {/* Mobile description */}
            <p className="block sm:hidden text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed mt-2.5">
              You can browse quotes and save favorites right here! To experience daily tap-to-reveal on a physical NFC/QR medallion, order your MyInspireTag.
            </p>
          </div>

          <Link
            href="/shop"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 sm:py-3 text-xs sm:text-[13px] font-semibold text-accent-foreground transition-all duration-200 hover:brightness-105 active:scale-[0.97] shrink-0 w-full md:w-auto shadow-sm"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Order MyInspireTag</span>
            <ArrowRight className="w-4 h-4 ml-0.5" />
          </Link>
        </motion.div>
      )}

      {/* 3. Explore Categories */}
      <CategorySection
        categories={categories}
        onSelectCategory={handleSelectCategory}
        disabled={receiveQuote.isPending}
        isSubscriber={isSubscriber}
      />



      {/* 5. Inspiration Streak — full-width */}
      <InspirationStreak streak={streak} />

      {/* 4. Library */}
      <section className="w-full">
        <h2 className="text-[18px] sm:text-[19px] md:text-[20px] font-semibold tracking-tight text-foreground mb-4 sm:mb-5">
          Library
        </h2>
        <LibrarySection
          savedCount={savedCount}
          recentCount={recentCount}
        />
      </section>

      {/* 6. Your Stats — secondary, collapsible */}
      {/* <YourStats statistics={statistics} isPremium={subscription?.isPremium} /> */}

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
                className="flex-1 h-11 rounded-xl bg-foreground text-background text-xs sm:text-sm font-semibold hover:opacity-90 transition cursor-pointer"
              >
                Reveal New Quote
              </button>
              <button
                type="button"
                onClick={() => setPendingRevealCategory(null)}
                className="h-11 px-4 rounded-xl border border-border bg-background text-xs sm:text-sm font-medium text-foreground-secondary hover:text-foreground transition cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowTrialModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-foreground mb-2">
              You&apos;ve completed your 3 free reveals
            </h3>
            <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed mb-5">
              Continue receiving daily inspiration with MyInspireTag+ or connect a physical MyInspireTag for a daily tap-to-reveal experience.
            </p>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/dashboard/user/premium"
                onClick={() => setShowTrialModal(false)}
                className="flex h-11 items-center justify-center rounded-xl bg-foreground text-background text-xs sm:text-sm font-semibold hover:opacity-90 transition"
              >
                Continue with MyInspireTag+
              </Link>
              <Link
                href="/shop"
                onClick={() => setShowTrialModal(false)}
                className="flex h-11 items-center justify-center rounded-xl border border-border bg-background text-xs sm:text-sm font-semibold text-foreground hover:bg-muted transition"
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