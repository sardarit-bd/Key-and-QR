"use client";

import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Share2,
  Sparkles,
  BookOpen,
  X,
  Gift,
  Check,
  Music,
  Clock,
  Info,
  ArrowRight,
  Database,
} from "lucide-react";
import { CategoryIcon } from "@/components/dashboard/admin/categories/categoryIconRegistry";
import { toast } from "react-hot-toast";
import api from "@/lib/api";
import favoriteService from "@/services/favorite-service/favorite.service";
import orderService from "@/services/order.service";
import { useAuthStore } from "@/store/authStore";
import {
  getPrettyCategoryLabel,
  resolveBackgroundImage,
} from "@/components/public/quote/category";

import VisualQuoteRenderer from "@/components/public/quote/VisualQuoteRenderer";
import VisualQuoteAudioPlayer from "@/components/public/quote/VisualQuoteAudioPlayer";
import useShareQuote from "@/hooks/useShareQuote";
import dynamic from "next/dynamic";
import GiftDedicationCard from "@/components/common/GiftDedicationCard";
import RevealTransition from "@/components/public/quote/RevealTransition";
import { shouldRestoreRevealedQuote, resolveQuoteRenderMode } from "./quoteRevealPersistence.utils";
import { lockBodyScroll } from "@/lib/scrollLock";

const ShareQuoteModal = dynamic(() => import("@/components/public/quote/ShareQuoteModal"), { ssr: false });
const HowItWorksModal = dynamic(() => import("@/components/public/quote/HowItWorksModal"), { ssr: false });

export default function PublicQuoteDisplay({ data, tagCode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isInitialized } = useAuthStore();

  const [quoteData, setQuoteData] = useState(data);

  const giftDedication =
    quoteData?.giftDedication ||
    data?.giftDedication ||
    quoteData?.latestQuote?.giftDedication ||
    (quoteData?.personalMessage || data?.personalMessage || quoteData?.gift?.giftMessage || data?.gift?.giftMessage
      ? {
          text:
            quoteData?.personalMessage ||
            data?.personalMessage ||
            quoteData?.gift?.giftMessage ||
            data?.gift?.giftMessage,
          senderName:
            quoteData?.giftSenderName ||
            data?.giftSenderName ||
            quoteData?.gift?.giftSenderName ||
            data?.gift?.giftSenderName ||
            quoteData?.author ||
            "A Loved One",
        }
      : null);

  const [showDedicationModal, setShowDedicationModal] = useState(false);
  const [dedicationSaved, setDedicationSaved] = useState(false);
  const [dedicationFavoriteLoading, setDedicationFavoriteLoading] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [showReflectModal, setShowReflectModal] = useState(false);
  const [showRevealTransition, setShowRevealTransition] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(
    () => quoteData?.defaultCategory || ""
  );
  // Gifted first-scan ceremony state: "intro" -> "reading" -> "done"
  const [giftCeremonyStep, setGiftCeremonyStep] = useState(
    () => (quoteData?.giftCeremonyPending ? "intro" : "done")
  );
  const [isOpeningGift, setIsOpeningGift] = useState(false);

  const selectableCategories = useMemo(() => {
    if (Array.isArray(quoteData?.availableCategories)) {
      return quoteData.availableCategories;
    }
    return [];
  }, [quoteData?.availableCategories]);

  const handleReadGiftMessage = () => {
    setIsOpeningGift(true);
    setTimeout(() => {
      setIsOpeningGift(false);
      setGiftCeremonyStep("reading");
    }, 900);
  };

  const handleContinueFromGift = async () => {
    try {
      await api.post(`/scan/gift-opened/${tagCode}`);
    } catch {
      // Non-blocking: proceed to inspiration experience
    }
    setQuoteData((prev) => (prev ? { ...prev, giftCeremonyPending: false, giftOpenedAt: new Date().toISOString() } : prev));
    setGiftCeremonyStep("done");
  };

  const [canvasRenderFailed, setCanvasRenderFailed] = useState(false);

  const handleViewCurrentQuote = async () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.prime();
    }

    const currentCandidate = quoteData?.latestQuote || null;
    const renderMode = resolveQuoteRenderMode(currentCandidate, quoteData);

    // If latestQuote is missing or incomplete, re-fetch read-only public scan data
    // (never call POST /scan/reveal to view the current quote).
    if ((!currentCandidate || renderMode === "unavailable") && tagCode) {
      try {
        const res = await api.get(`/scan/public/${tagCode}`, { timeout: 5000 });
        const refreshed = res?.data?.data;
        if (refreshed?.latestQuote) {
          setQuoteData(refreshed);
        }
      } catch {
        // Proceed to safe unavailable fallback if refresh fails
      }
    }

    setCanvasRenderFailed(false);
    setIsRevealed(true);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.play().catch(() => {});
    }
  };

  const isPersonalMessage = Boolean(
    quoteData?.isPersonalMessage || quoteData?.latestQuote?.isPersonalMessage
  );

  // Initialize isRevealed dynamically: if gift ceremony is pending, show ceremony first;
  // otherwise if a quote was already revealed in the current window (free OR subscriber)
  // or it's a personal message, restore the revealed quote immediately on refresh.
  const [isRevealed, setIsRevealed] = useState(() => shouldRestoreRevealedQuote(quoteData));
  const [isRevealing, setIsRevealing] = useState(false);
  const [isLimitReached, setIsLimitReached] = useState(
    () => Boolean(quoteData?.canReveal === false && (!quoteData?.latestQuote || quoteData?.dailyLimitReached))
  );
  const [showUnlockedNotice, setShowUnlockedNotice] = useState(() => {
    return Boolean(
      !quoteData?.canReveal &&
        (quoteData?.isAlreadyUnlockedToday ||
          quoteData?.latestQuote?.isAlreadyUnlockedToday ||
          quoteData?.message ||
          quoteData?.latestQuote?.message)
    );
  });

  // Auto-dismiss the already-unlocked notice after 4 seconds so it doesn't obstruct quote & actions
  useEffect(() => {
    if (!showUnlockedNotice) return;
    const timer = setTimeout(() => {
      setShowUnlockedNotice(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, [showUnlockedNotice]);

  const lastClickTimeRef = useRef(0);

  // Sync quoteData if parent passes updated data prop
  useEffect(() => {
    if (data) {
      setQuoteData(data);
      if (data.giftCeremonyPending) {
        setGiftCeremonyStep((prev) => (prev === "done" ? "intro" : prev));
      }
      if (shouldRestoreRevealedQuote(data)) {
        setIsRevealed(true);
      }
      if (data.canReveal === false && (!data.latestQuote || data.dailyLimitReached)) {
        setIsLimitReached(true);
      }
    }
  }, [data]);

  useEffect(() => {
    document.body.style.backgroundColor = '#000000';
    const releaseScrollLock = lockBodyScroll();
    return () => {
      document.body.style.backgroundColor = '';
      releaseScrollLock();
      document.body.style.pointerEvents = 'auto';
    };
  }, []);

  useEffect(() => {
    if (quoteData) {
      if (quoteData.canReveal === false && (!quoteData.latestQuote || quoteData.dailyLimitReached)) {
        setIsLimitReached(true);
      }
      if (!quoteData.giftCeremonyPending && shouldRestoreRevealedQuote(quoteData)) {
        setIsRevealed(true);
      }
    }
  }, [quoteData]);

  // Next reset timestamp calculation and live countdown
  const resetTimestamp = useMemo(() => {
    const raw = quoteData?.nextResetTime || quoteData?.nextAvailableAt;
    if (!raw) return null;
    const t = new Date(raw).getTime();
    return Number.isFinite(t) ? t : null;
  }, [quoteData]);

  const [timeRemainingMs, setTimeRemainingMs] = useState(() => {
    if (!resetTimestamp) return quoteData?.timeUntilResetMs || 0;
    return Math.max(0, resetTimestamp - Date.now());
  });

  const expiredSyncRef = useRef(null);

  useEffect(() => {
    if (!resetTimestamp) return;
    const handleExpiration = () => {
      setIsLimitReached(false);
      setQuoteData((prev) =>
        prev
          ? {
              ...prev,
              canReveal: true,
              dailyLimitReached: false,
              nextResetTime: null,
              timeUntilResetMs: 0,
            }
          : prev
      );
      if (tagCode && expiredSyncRef.current !== resetTimestamp) {
        expiredSyncRef.current = resetTimestamp;
        api
          .get(`/scan/public/${tagCode}`, { timeout: 5000 })
          .then((res) => {
            if (res?.data?.data) {
              setQuoteData(res.data.data);
              if (res.data.data.canReveal) {
                setIsLimitReached(false);
              }
            }
          })
          .catch(() => {});
      }
    };

    const updateCountdown = () => {
      const remaining = Math.max(0, resetTimestamp - Date.now());
      setTimeRemainingMs(remaining);
      if (remaining === 0) {
        handleExpiration();
        return true;
      }
      return false;
    };

    if (updateCountdown()) return;
    const interval = setInterval(() => {
      if (updateCountdown()) {
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [resetTimestamp, tagCode]);

  const formattedCountdown = useMemo(() => {
    if (timeRemainingMs <= 0) return null;
    const totalSeconds = Math.floor(timeRemainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, [timeRemainingMs]);

  // Active quote data for display (either latestQuote or root quote payload)
  const activeQuote = quoteData?.latestQuote || (quoteData?.quote || quoteData?.text ? quoteData : null);

  const quoteText = activeQuote?.quote || activeQuote?.text || "";
  const quoteAuthor = activeQuote?.author;
  const resolvedQuoteCategory =
    activeQuote?.category ||
    selectedCategory ||
    quoteData?.defaultCategory ||
    quoteData?.category ||
    "inspire";
  const category = activeQuote?.isPersonalGift ? "personal" : resolvedQuoteCategory;

  const audioTrack = useMemo(() => {
    const findAudioEl = (elements) =>
      elements?.find((e) => e.type === 'audio' && (e.audioData?.source || e.audioData?.url))?.audioData;

    const rawAudio =
      activeQuote?.audioTrack ||
      activeQuote?.backgroundMusic ||
      quoteData?.audioTrack ||
      quoteData?.backgroundMusic ||
      findAudioEl(activeQuote?.editorData?.mobile?.elements) ||
      findAudioEl(activeQuote?.editorData?.desktop?.elements) ||
      findAudioEl(activeQuote?.editorData?.elements) ||
      findAudioEl(quoteData?.editorData?.mobile?.elements) ||
      findAudioEl(quoteData?.editorData?.desktop?.elements) ||
      findAudioEl(quoteData?.editorData?.elements) ||
      activeQuote?.editorData?.mobile?.audio ||
      activeQuote?.editorData?.desktop?.audio ||
      activeQuote?.editorData?.audio ||
      quoteData?.editorData?.mobile?.audio ||
      quoteData?.editorData?.desktop?.audio ||
      quoteData?.editorData?.audio ||
      activeQuote?.audio ||
      activeQuote?.audioUrl ||
      quoteData?.audio ||
      quoteData?.audioUrl ||
      null;

    if (!rawAudio) return null;
    if (typeof rawAudio === 'string') {
      return { source: rawAudio, autoplay: true, loop: true };
    }
    if (rawAudio?.source) {
      return rawAudio;
    }
    if (rawAudio?.url) {
      return { ...rawAudio, source: rawAudio.url };
    }
    return null;
  }, [activeQuote, quoteData]);

  const audioPlayerRef = useRef(null);

  const handleReveal = async () => {
    const now = Date.now();
    // Throttle rapid repeated clicks (400ms debounce/throttle)
    if (now - lastClickTimeRef.current < 400) {
      return;
    }
    lastClickTimeRef.current = now;

    if (isRevealing || isRevealed) return;

    // Pre-warm the audio element synchronously on the direct user gesture
    if (audioPlayerRef.current) {
      audioPlayerRef.current.prime();
    }

    // If today's quote has already been unlocked, simply reveal the existing latestQuote and play audio on user gesture
    if (!quoteData?.canReveal) {
      setIsRevealed(true);
      if (audioPlayerRef.current) {
        audioPlayerRef.current.play().catch((audioErr) => {
          console.warn("Audio autoplay blocked:", audioErr);
        });
      }
      return;
    }

    if (quoteData?.needsCategorySelection && !selectedCategory) {
      toast.error("Please choose your inspiration category first");
      return;
    }

    setIsRevealing(true);
    setShowRevealTransition(true);
    const animStart = Date.now();
    try {
      const revealPayload = selectedCategory ? { category: selectedCategory } : {};
      const response = await api.post(`/scan/reveal/${tagCode}`, revealPayload);
      const unlockedData = response.data?.data;
      const remainingDelay = Math.max(0, 2350 - (Date.now() - animStart));
      if (remainingDelay > 0) {
        await new Promise((r) => setTimeout(r, remainingDelay));
      }
      setShowRevealTransition(false);
      if (unlockedData) {
        // Resolve incoming audio track from unlocked quote payload
        const activeUnlocked = unlockedData.latestQuote || unlockedData.quote || unlockedData;
        const findAudioEl = (elements) =>
          elements?.find((e) => e.type === 'audio' && (e.audioData?.source || e.audioData?.url))?.audioData;

        const incomingAudio =
          activeUnlocked?.audioTrack ||
          activeUnlocked?.backgroundMusic ||
          unlockedData?.audioTrack ||
          unlockedData?.backgroundMusic ||
          findAudioEl(activeUnlocked?.editorData?.mobile?.elements) ||
          findAudioEl(activeUnlocked?.editorData?.desktop?.elements) ||
          findAudioEl(activeUnlocked?.editorData?.elements) ||
          findAudioEl(unlockedData?.editorData?.mobile?.elements) ||
          findAudioEl(unlockedData?.editorData?.desktop?.elements) ||
          findAudioEl(unlockedData?.editorData?.elements) ||
          activeUnlocked?.editorData?.mobile?.audio ||
          activeUnlocked?.editorData?.desktop?.audio ||
          activeUnlocked?.editorData?.audio ||
          unlockedData?.editorData?.mobile?.audio ||
          unlockedData?.editorData?.desktop?.audio ||
          unlockedData?.editorData?.audio ||
          activeUnlocked?.audio ||
          activeUnlocked?.audioUrl ||
          unlockedData?.audio ||
          unlockedData?.audioUrl ||
          null;

        const resolvedTrack =
          typeof incomingAudio === 'string'
            ? { source: incomingAudio, autoplay: true, loop: true }
            : incomingAudio?.source
              ? incomingAudio
              : incomingAudio?.url
                ? { ...incomingAudio, source: incomingAudio.url }
                : null;

        setQuoteData(unlockedData);
        setIsRevealed(true); // Trigger visual card entrance immediately with data

        // Fire audio playback concurrently without blocking visual flow
        if (audioPlayerRef.current && resolvedTrack?.source) {
          audioPlayerRef.current.play(resolvedTrack).catch((err) => {
            console.warn("Reveal audio play unhandled rejection:", err);
          });
        }
      } else {
        setIsRevealed(true);
      }
    } catch (err) {
      setShowRevealTransition(false);
      const isLimit =
        err.response?.status === 429 ||
        err.response?.data?.code === "DAILY_LIMIT_REACHED" ||
        err.response?.data?.message?.toLowerCase().includes("limit");

      const isNetworkError =
        !err.response ||
        err.code === "ERR_NETWORK" ||
        err.code === "ECONNABORTED" ||
        err.message?.toLowerCase().includes("network") ||
        err.message?.toLowerCase().includes("timeout") ||
        (typeof navigator !== "undefined" && !navigator.onLine);

      // 1. Check if the error response payload itself contains latestQuote
      const payloadQuote = err.response?.data?.data?.latestQuote || err.response?.data?.latestQuote;
      if (payloadQuote) {
        setQuoteData((prev) => ({
          ...prev,
          ...err.response?.data?.data,
          latestQuote: payloadQuote,
          canReveal: false,
        }));
        setIsRevealed(true);
        if (audioPlayerRef.current) {
          audioPlayerRef.current.play().catch(() => { });
        }
        return;
      }

      // 2. If network drop or 429 occurs, attempt a quick re-verification with GET /scan/public/${tagCode}
      // in case the server processed the reveal but network dropped during response
      if (isNetworkError || isLimit) {
        try {
          const verifyRes = await api.get(`/scan/public/${tagCode}`, { timeout: 4000 });
          const verifiedData = verifyRes.data?.data;
          if (verifiedData?.latestQuote) {
            setQuoteData(verifiedData);
            setIsRevealed(true);
            if (audioPlayerRef.current) {
              audioPlayerRef.current.play().catch(() => { });
            }
            return;
          }
        } catch {
          // If re-verification fails (e.g. still offline), continue with error handling
        }
      }

      if (isLimit) {
        setIsLimitReached(true);
        const resetTime = err.response?.data?.nextResetTime || err.response?.data?.nextAvailableAt;
        if (resetTime) {
          setQuoteData((prev) => ({
            ...prev,
            nextResetTime: resetTime,
            timeUntilResetMs: err.response?.data?.timeUntilResetMs,
            canReveal: false,
            dailyLimitReached: true,
          }));
        }
        // If quote is already present, reveal it gracefully
        if (quoteData?.latestQuote) {
          setIsRevealed(true);
          if (audioPlayerRef.current) {
            audioPlayerRef.current.play().catch(() => { });
          }
        } else {
          toast.error("Daily limit reached. Free users can reveal 1 quote per day. Scan again tomorrow!", {
            id: "daily-limit-reached-toast",
          });
        }
      } else if (isNetworkError) {
        toast.error("Connection lost. Please check your internet and tap to reveal.", {
          id: "reveal-quote-network-error-toast",
        });
      } else if (err.response?.data?.code === "CATEGORY_NO_QUOTES_AVAILABLE") {
        toast.error(
          err.response?.data?.message ||
            "No quotes available in this category right now. Please choose another category.",
          {
            id: "category-no-quotes-toast",
          }
        );
      } else {
        const msg = err.response?.data?.message || "Failed to reveal today's quote. Please try again.";
        toast.error(msg, {
          id: "reveal-quote-error-toast",
        });
      }
    } finally {
      setIsRevealing(false);
    }
  };

  const editorData = activeQuote?.editorData || quoteData?.editorData;
  const hasFabricCanvas = Boolean(
    editorData &&
    ((editorData.mobile?.elements && editorData.mobile.elements.length > 0) ||
      (editorData.desktop?.elements && editorData.desktop.elements.length > 0) ||
      (editorData.elements && editorData.elements.length > 0))
  );

  const renderedDesktopUrl =
    activeQuote?.renderedImages?.desktop?.url ||
    quoteData?.renderedImages?.desktop?.url ||
    null;

  const renderedMobileUrl =
    activeQuote?.renderedImages?.mobile?.url ||
    quoteData?.renderedImages?.mobile?.url ||
    null;

  const hasRenderedImage = Boolean(renderedDesktopUrl || renderedMobileUrl);
  const isVisualQuote = Boolean((hasFabricCanvas && !canvasRenderFailed) || hasRenderedImage);
  const quoteRenderMode = resolveQuoteRenderMode(activeQuote, quoteData, {
    canvasFailed: canvasRenderFailed,
  });

  useEffect(() => {
    setCanvasRenderFailed(false);
  }, [activeQuote?._id, editorData]);

  const handleCanvasRenderError = useCallback(() => {
    setCanvasRenderFailed(true);
  }, []);

  // Comprehensive image resolution
  const resolvedBgUrl = useMemo(() => {
    const rawImage =
      renderedMobileUrl ||
      renderedDesktopUrl ||
      (activeQuote?.renderedImage && typeof activeQuote.renderedImage === "string" ? activeQuote.renderedImage : activeQuote?.renderedImage?.url) ||
      activeQuote?.imageUrl ||
      activeQuote?.image ||
      activeQuote?.editorData?.background?.url ||
      quoteData?.imageUrl ||
      quoteData?.image ||
      resolveBackgroundImage(category) ||
      null;

    if (!rawImage) return null;
    if (typeof rawImage === "string") return rawImage;
    return rawImage?.src || null;
  }, [activeQuote, quoteData, category, renderedMobileUrl, renderedDesktopUrl]);

  const categoryLabel = getPrettyCategoryLabel(category);
  const currentQuoteId =
    activeQuote?._id ||
    quoteData?._id ||
    (isPersonalMessage && giftDedication?.quoteId) ||
    null;
  const canFavorite = Boolean(currentQuoteId);

  const [saved, setSaved] = useState(false);
  const [favoriteId, setFavoriteId] = useState(null);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [isClaimed, setIsClaimed] = useState(false);

  const isAlreadyOwned = Boolean(quoteData?.isAlreadyOwned ?? data?.isAlreadyOwned);
  const isGift = Boolean(data?.isGift || data?.gift || data?.giftOrderId || data?.giftStatus || data?.gift?.giftStatus || giftDedication);
  const isGiftBuyer = Boolean(data?.gift?.isBuyer);
  const isGiftClaimable = !isAlreadyOwned && !isGiftBuyer && (data?.isClaimable || data?.gift?.isClaimable) && !isClaimed;
  const giftOrderId = data?.giftOrderId || data?.gift?.orderId || giftDedication?.orderId;

  const handleClaimGift = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (!giftOrderId) {
      toast.error("Unable to identify gift order");
      return;
    }

    setIsClaiming(true);
    try {
      const res = await orderService.claimGift(giftOrderId, tagCode);
      if (res?.success) {
        toast.success("🎉 Gift claimed successfully! This MyInspireTag is now yours.");
        setIsClaimed(true);
      } else {
        toast.error(res?.message || "Failed to claim gift");
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || "Failed to claim gift";
      toast.error(errorMsg);
    } finally {
      setIsClaiming(false);
    }
  };

  const checkFavoriteStatus = async () => {
    const id = currentQuoteId;
    if (!id) return;
    try {
      const response = await favoriteService.checkFavorite({ quoteId: id });
      const result = response?.data;
      setSaved(!!result?.exists);
      setFavoriteId(result?.favoriteId || null);
    } catch (error) {
      console.error("Check favorite failed:", error);
    }
  };

  useEffect(() => {
    if (isInitialized && user && canFavorite && currentQuoteId) {
      checkFavoriteStatus();
    }
  }, [isInitialized, user, tagCode, canFavorite, currentQuoteId]);

  const checkDedicationFavoriteStatus = async () => {
    if (!giftDedication?.quoteId || !user) return;
    try {
      const response = await favoriteService.checkFavorite({ quoteId: giftDedication.quoteId });
      setDedicationSaved(!!response?.data?.exists);
    } catch (err) { }
  };

  useEffect(() => {
    if (isInitialized && user && giftDedication?.quoteId) {
      checkDedicationFavoriteStatus();
    }
  }, [isInitialized, user, giftDedication?.quoteId]);

  const handleFavoriteDedication = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!giftDedication?.quoteId) {
      toast.error("Gift dedication cannot be saved right now");
      return;
    }

    try {
      setDedicationFavoriteLoading(true);
      await favoriteService.addFavorite({ quoteId: giftDedication.quoteId });
      setDedicationSaved(true);
      toast.success("Saved gift dedication to favorites!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save dedication");
    } finally {
      setDedicationFavoriteLoading(false);
    }
  };

  const goToAuth = (type = "register") => {
    if (typeof window !== "undefined" && (activeQuote || quoteData)) {
      try {
        if (!isAlreadyOwned) {
          const quoteToPreserve = {
            _id: activeQuote?._id || quoteData?._id || null,
            quote: quoteText || activeQuote?.quote || activeQuote?.text || "",
            text: quoteText || activeQuote?.quote || activeQuote?.text || "",
            author: quoteAuthor || activeQuote?.author || "",
            category: category || activeQuote?.category || "faith",
            isPersonalMessage: !!isPersonalMessage,
            isGift: Boolean(activeQuote?.isGift || quoteData?.isGift || activeQuote?.giftDedication || quoteData?.giftDedication),
            isPersonalGift: Boolean(activeQuote?.isPersonalGift || quoteData?.isPersonalGift || isPersonalMessage),
            giftDedication: activeQuote?.giftDedication || quoteData?.giftDedication || null,
            giftSenderName:
              activeQuote?.giftDedication?.senderName ||
              quoteData?.giftDedication?.senderName ||
              activeQuote?.giftSenderName ||
              quoteData?.giftSenderName ||
              quoteAuthor ||
              null,
            orderId: activeQuote?.giftOrderId || quoteData?.giftOrderId || activeQuote?.orderId || quoteData?.orderId || null,
            giftOrderId: activeQuote?.giftOrderId || quoteData?.giftOrderId || null,
            renderedImages: activeQuote?.renderedImages || quoteData?.renderedImages || null,
            editorData: activeQuote?.editorData || quoteData?.editorData || null,
            image: resolvedBgUrl || null,
            audioTrack: audioTrack || null,
            tagCode: tagCode || null,
            timestamp: Date.now(),
            isAlreadyOwned: false,
          };
          localStorage.setItem("pending_dashboard_quote", JSON.stringify(quoteToPreserve));
        } else {
          localStorage.removeItem("pending_dashboard_quote");
        }
      } catch (err) {
        console.error("Failed to save pending quote:", err);
      }
    }

    const target = type === "register" ? "/signup" : "/login";
    const tagParam = tagCode ? `&tagCode=${encodeURIComponent(tagCode)}` : "";
    router.push(`${target}?redirect=${encodeURIComponent(`/t/${tagCode || ""}`)}${tagParam}`);
  };

  const handleFavoriteClick = async () => {
    if (!canFavorite || !isInitialized || favoriteLoading) return;
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    const id = currentQuoteId;
    if (!id) {
      toast.error("This quote can't be saved right now");
      return;
    }

    // Removing an existing favorite does not require Premium
    if (saved && favoriteId) {
      try {
        setFavoriteLoading(true);
        await favoriteService.removeFavorite(favoriteId);
        setSaved(false);
        setFavoriteId(null);
        toast.success("Removed from favorites");
      } catch (error) {
        console.error("Favorite action failed:", error);
        toast.error(error.response?.data?.message || "Failed to remove favorite");
      } finally {
        setFavoriteLoading(false);
      }
      return;
    }

    // Save quote to collection (available to all registered users)
    try {
      setFavoriteLoading(true);
      const response = await favoriteService.addFavorite({ quoteId: id });
      setSaved(true);
      setFavoriteId(response?.data?._id || null);
      toast.success("Saved to favorites");
    } catch (error) {
      console.error("Favorite action failed:", error);
      toast.error(error.response?.data?.message || "Failed to save favorite");
    } finally {
      setFavoriteLoading(false);
    }
  };

  const { isShareOpen, shareData, closeShare, shareQuote } = useShareQuote();

  const handleShare = () => {
    shareQuote({
      quoteId: currentQuoteId || activeQuote?._id || quoteData?._id || data?._id || data?.id || null,
      tagCode: tagCode || quoteData?.tagCode || data?.tagCode || null,
      latestQuote: quoteData?.latestQuote || null,
      text: quoteText,
      author: quoteAuthor,
      category,
      imageUrl: resolvedBgUrl,
    });
  };

  const handleReflect = () => {
    setShowReflectModal(true);
  };

  useEffect(() => {
    if (!showReflectModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowReflectModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showReflectModal]);

  return (
    <div className="fixed inset-0 w-full h-full h-[100dvh] bg-black overflow-hidden overscroll-none select-none z-10 text-white flex flex-col justify-between">
      {/* 100% Full-Screen Edge-to-Edge Visual Quote Artwork Stage (Fabric Canvas / Pre-rendered Image / Wallpaper) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={isRevealed ? { opacity: 1, scale: 1 } : { opacity: 0.3, scale: 0.98 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 w-full h-full bg-black overflow-hidden pointer-events-none -z-10"
      >
        {hasFabricCanvas && !canvasRenderFailed ? (
          <VisualQuoteRenderer
            editorData={editorData}
            mode="auto"
            showAudioPlayer={false}
            fit="cover"
            className="w-full h-full"
            onRenderError={handleCanvasRenderError}
          />
        ) : hasRenderedImage ? (
          <picture className="w-full h-full flex items-center justify-center">
            {renderedMobileUrl && (
              <source media="(max-width: 639px)" srcSet={renderedMobileUrl} />
            )}
            {renderedDesktopUrl && (
              <source media="(min-width: 640px)" srcSet={renderedDesktopUrl} />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={renderedMobileUrl || renderedDesktopUrl}
              alt={quoteText || "Daily Inspiration"}
              className="w-full h-full object-cover object-center"
            />
          </picture>
        ) : resolvedBgUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedBgUrl}
            alt="Background"
            className="absolute inset-0 w-full h-full object-cover object-center -z-20 pointer-events-none"
          />
        ) : null}

        {/* Dark translucent frosted scrim behind floating actions so controls are 100% crisp over bright images */}
        <div className="absolute inset-x-0 bottom-0 h-56 sm:h-64 bg-gradient-to-t from-black/85 via-black/45 to-transparent -z-10 pointer-events-none" />
      </motion.div>

      {/* Full-Screen Interaction Overlay for Autoplay Audio on Mobile */}
      <AnimatePresence>
        {!isRevealed && (
          <motion.div
            key="reveal-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 z-50 h-full w-full flex flex-col justify-between items-center px-4 py-6 bg-black/90 backdrop-blur-2xl text-center select-none overflow-y-auto overscroll-contain"
            style={
              resolvedBgUrl
                ? {
                  backgroundImage: `radial-gradient(ellipse at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.95) 100%), url(${resolvedBgUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
                : undefined
            }
          >
            {/* Ambient glow */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 rounded-full bg-amber-500/20 blur-3xl" />
            </div>

            {/* Top: Category Pill */}
            <div className="relative z-10 pt-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-neutral-950/45 backdrop-blur-xl saturate-150 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#f3d6a0] shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_8px_24px_rgba(0,0,0,0.5)]">
                <Sparkles size={11} className="text-amber-400 fill-current" />
                <span>{categoryLabel}</span>
              </div>
            </div>

            {/* Center: Hero Teaser & Reveal Button */}
            <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center my-auto px-4 max-w-sm">
              {isLimitReached && !quoteData?.latestQuote ? (
                <div className="flex flex-col items-center">
                  <div className="relative mb-5 flex h-16 w-16 items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-[#E6C79C]/15 blur-xl animate-pulse" />
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-neutral-950/85 backdrop-blur-md shadow-lg">
                      <Clock size={24} className="text-[#F3DEC0]" />
                    </div>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-white drop-shadow-md mb-2">
                    Daily Limit Reached
                  </h2>
                  <p className="text-xs sm:text-sm text-white/70 font-light leading-relaxed mb-6 max-w-[280px]">
                    You have unlocked today&apos;s quote allocation. Your next quote resets in:
                  </p>

                  {/* Countdown Timer Display */}
                  <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/15 bg-neutral-950/80 px-5 py-3 shadow-lg mb-4 backdrop-blur-xl">
                    <Clock size={16} className="text-[#E6C79C] animate-pulse" />
                    <span className="font-mono text-xl sm:text-2xl font-bold tracking-widest text-[#F3DEC0]">
                      {formattedCountdown || "00:00:00"}
                    </span>
                  </div>

                  <p className="text-[11px] text-white/45 font-light mb-5">
                    Next quote available after 24 hours
                  </p>

                  {quoteData?.latestQuote && (
                    <button
                      type="button"
                      onClick={handleViewCurrentQuote}
                      className="cursor-pointer inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-6 py-2.5 text-xs sm:text-sm font-medium text-white transition"
                    >
                      View Current Quote
                    </button>
                  )}
                </div>
              ) : giftCeremonyStep === "intro" ? (
                <div className="flex flex-col items-center w-full max-w-sm px-2">
                  <div className="relative mb-6 flex flex-col items-center">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-8 rounded-full bg-[#e6c79c]/15 blur-2xl"
                    />
                    <img
                      src="/logo/MyInspireTag-White-Logo.png"
                      alt="MyInspireTag"
                      className="relative h-10 w-10 object-contain mb-4 opacity-95"
                    />
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFE7DC]/10 border border-[#EFE7DC]/20 shadow-[0_0_28px_rgba(239,231,220,0.18)]">
                      <Gift size={28} className="text-[#EFE7DC]" strokeWidth={1.7} />
                    </div>
                  </div>
                  <h2
                    className="text-3xl sm:text-4xl font-normal tracking-tight text-white leading-[1.15] mb-3"
                    style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
                  >
                    A Gift Message for You
                  </h2>
                  <p className="text-sm text-white/75 font-light leading-relaxed mb-8 max-w-[270px]">
                    Someone included a personal note with this MyInspireTag.
                  </p>
                  <button
                    type="button"
                    disabled={isOpeningGift}
                    onClick={handleReadGiftMessage}
                    className="cursor-pointer inline-flex w-full max-w-[280px] items-center justify-center gap-2.5 rounded-full bg-[#EFE7DC] text-[#1A1714] px-7 py-3.5 text-sm font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.4)] hover:bg-[#F7F1E8] active:scale-[0.98] transition disabled:opacity-70"
                  >
                    <span>{isOpeningGift ? "Opening..." : "Read Message"}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <div className="mt-6 inline-flex items-center gap-2 text-xs text-white/55">
                    <Database size={14} className="text-white/50 shrink-0" aria-hidden="true" />
                    <span>This message will stay saved in your collection.</span>
                  </div>
                </div>
              ) : giftCeremonyStep === "reading" && giftDedication ? (
                <div className="relative flex flex-col items-center w-full max-w-[380px] px-1">
                  {/* Subtle warm champagne-gold radial aura behind the card */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-6 top-8 bottom-12 rounded-full bg-[#e6c79c]/14 blur-3xl"
                  />

                  {/* Brand Mark */}
                  <div className="relative z-10 flex flex-col items-center mb-5">
                    <img
                      src="/logo/MyInspireTag-White-Logo.png"
                      alt="MyInspireTag"
                      className="h-11 w-11 object-contain drop-shadow-[0_2px_14px_rgba(230,199,156,0.35)]"
                    />
                  </div>

                  {/* Premium Ivory Message Card with Champagne-Gold Hairline Border */}
                  <div className="relative z-10 w-full rounded-[22px] bg-[#F4EDE2] border border-[#D6B98C]/55 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] mb-6">
                    <div className="w-full rounded-[17px] border border-[#C9A875]/30 px-6 py-7 sm:px-7 sm:py-8 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8C7355] mb-1.5">
                        A Personal Note
                      </p>
                      <h3
                        className="text-[26px] sm:text-[28px] font-normal tracking-tight text-[#1B1713] leading-tight mb-1.5"
                        style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
                      >
                        Personal Message
                      </h3>
                      <p className="text-[13px] italic text-[#665949] pb-4 mb-5 border-b border-[#C9A875]/35">
                        From {giftDedication.senderName || "a loved one"}
                      </p>

                      <div className="w-full max-h-56 overflow-y-auto px-1 text-center">
                        <p
                          className="text-[16px] sm:text-[17px] text-[#241E18] leading-[1.7] whitespace-pre-wrap"
                          style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
                        >
                          <span className="text-3xl leading-none text-[#B89B72] align-top mr-1">&ldquo;</span>
                          {giftDedication.text}
                          <span className="text-xl leading-none text-[#B89B72] ml-0.5">&rdquo;</span>
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-center gap-3">
                        <span className="h-px w-8 bg-[#C9A875]/45" aria-hidden="true" />
                        <Heart size={16} className="text-[#8B3A3A] fill-[#8B3A3A]" aria-hidden="true" />
                        <span className="h-px w-8 bg-[#C9A875]/45" aria-hidden="true" />
                      </div>
                    </div>
                  </div>

                  {/* Premium Warm Champagne CTA */}
                  <button
                    type="button"
                    onClick={handleContinueFromGift}
                    className="relative z-10 cursor-pointer inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#F2E7D8] via-[#EADAC5] to-[#E2CEB3] border border-[#D6B98C]/60 text-[#1A1612] px-7 py-3.5 text-sm font-semibold tracking-wide shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:brightness-105 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <span>Continue to Your Inspiration</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center w-full max-w-md px-1">
                  {!quoteData?.needsCategorySelection && (
                    <div className="relative mb-6 flex flex-col items-center">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-8 rounded-full bg-[#e6c79c]/15 blur-2xl"
                      />
                      <img
                        src="/logo/MyInspireTag-White-Logo.png"
                        alt="MyInspireTag"
                        className="relative h-11 w-11 object-contain drop-shadow-[0_2px_14px_rgba(230,199,156,0.35)]"
                      />
                    </div>
                  )}

                  <h2
                    className="text-3xl sm:text-4xl font-normal tracking-tight text-white drop-shadow-md leading-[1.15] mb-2.5"
                    style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
                  >
                    {quoteData?.needsCategorySelection ? "Choose Your Inspiration" : "Your inspiration is ready"}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/75 font-light leading-relaxed mb-7 max-w-[320px]">
                    {quoteData?.needsCategorySelection
                      ? "Choose the category you would like your MyInspireTag to inspire you with each day."
                      : quoteData?.isSubscriber && quoteData?.dailyLimit
                        ? `${quoteData.remainingQuotesToday ?? 0} of ${quoteData.dailyLimit} reveals remaining today`
                        : "A new quote is available for you today."}
                  </p>

                  {/* Centralized Category Card Grid (First Scan OR Plus Subscriber) */}
                  {(quoteData?.needsCategorySelection || quoteData?.isSubscriber) && (
                    <div className="grid grid-cols-2 min-[380px]:grid-cols-3 gap-2.5 sm:gap-3 w-full mb-5">
                      {selectableCategories.map((cat) => {
                        const isSelected = selectedCategory === cat.slug;
                        return (
                          <button
                            key={cat._id || cat.slug}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedCategory(cat.slug)}
                            className={`cursor-pointer flex flex-col items-center justify-center gap-2 rounded-xl border px-2 py-4 sm:py-5 text-center transition-all duration-200 active:scale-[0.97] ${
                              isSelected
                                ? "border-[#E6C79C]/85 bg-[#262018]/95 text-white shadow-[0_0_22px_rgba(230,199,156,0.22)] ring-1 ring-[#E6C79C]/40"
                                : "border-white/12 bg-[#161513]/85 text-white/85 hover:border-white/30 hover:bg-[#1E1C19]/90"
                            }`}
                          >
                            <CategoryIcon
                              category={cat}
                              size={24}
                              color={isSelected ? "#F3DEC0" : "#D9C7AE"}
                            />
                            <span className="text-xs sm:text-[13px] font-medium leading-tight line-clamp-2">
                              {cat.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {quoteData?.needsCategorySelection && !quoteData?.isSubscriber && (
                    <div className="flex items-start gap-2.5 text-left text-[11px] sm:text-xs text-white/65 leading-relaxed mb-6 max-w-[330px]">
                      <Clock size={16} className="text-white/60 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        You&apos;ll receive {quoteData?.dailyLimit || 1} new quote every 24 hours. Inspire+ can choose different categories and get more daily quotes.
                      </span>
                    </div>
                  )}

                  {/* Primary Reveal / Continue Button */}
                  <motion.button
                    type="button"
                    disabled={
                      isRevealing ||
                      isLimitReached ||
                      (quoteData?.needsCategorySelection && !selectedCategory)
                    }
                    whileHover={!isRevealing && !isLimitReached ? { scale: 1.02 } : {}}
                    whileTap={!isRevealing && !isLimitReached ? { scale: 0.97 } : {}}
                    onClick={handleReveal}
                    className={`cursor-pointer group relative inline-flex w-full max-w-[340px] items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold transition-all duration-200 disabled:opacity-45 disabled:cursor-not-allowed ${
                      quoteData?.needsCategorySelection
                        ? selectedCategory
                          ? "bg-[#EFE7DC] text-[#1A1714] shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[#F7F1E8]"
                          : "bg-white/20 text-white/80"
                        : "bg-[#EFE7DC] text-[#1A1714] shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[#F7F1E8]"
                    }`}
                  >
                    {isRevealing && (
                      <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    )}
                    <span className="tracking-wide">
                      {isRevealing
                        ? "Revealing..."
                        : quoteData?.needsCategorySelection
                          ? "Continue"
                          : "Reveal New Quote"}
                    </span>
                    {!quoteData?.needsCategorySelection && !isRevealing && (
                      <ArrowRight size={16} aria-hidden="true" />
                    )}
                  </motion.button>

                  {quoteData?.latestQuote && !quoteData?.needsCategorySelection && (
                    <button
                      type="button"
                      onClick={handleViewCurrentQuote}
                      className="mt-3 cursor-pointer inline-flex w-full max-w-[340px] items-center justify-center rounded-full border border-white/25 bg-white/5 hover:bg-white/15 px-7 py-3 text-sm font-medium text-white transition"
                    >
                      View Current Quote
                    </button>
                  )}

                  {!quoteData?.needsCategorySelection && formattedCountdown && (
                    <div className="mt-6 flex flex-col items-center gap-1">
                      <span className="text-[11px] uppercase tracking-[0.16em] text-white/55">
                        Next quote available in
                      </span>
                      <span className="font-mono text-base font-semibold tracking-widest text-[#F3DEC0]">
                        {formattedCountdown}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom branding */}
            <div className="relative z-10 pb-2">
              <p className="text-[11px] text-[#e6b76f]/70 tracking-widest uppercase font-light">
                myinspiretag.com
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header Bar: Centered Brand Mark, Category Pill, & Audio Control */}
      <header className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 sm:px-6 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] sm:pt-[calc(1rem+env(safe-area-inset-top,0px))] pointer-events-auto">
        {/* Left: Audio Control + Info (i) Button */}
        <div className="flex items-center justify-start gap-2 min-w-[70px] sm:min-w-[90px]">
          <VisualQuoteAudioPlayer
            ref={audioPlayerRef}
            track={audioTrack}
            disableAutoplay={!isRevealed}
            compact
          />
          <button
            type="button"
            onClick={() => setShowHowItWorks(true)}
            aria-label="How It Works"
            title="How It Works"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white/85 hover:bg-black/75 hover:text-white backdrop-blur-md transition cursor-pointer"
          >
            <Info size={14} />
          </button>
        </div>

        {/* Center: MyInspireTag Brand */}
        <div className="flex flex-col items-center justify-center">
          <span className="font-serif italic text-white/95 text-xs sm:text-sm tracking-widest font-semibold drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] uppercase">
            MyInspireTag
          </span>
        </div>

        {/* Right: Compact Gift Icon Button (replaces Inspiration text badge) */}
        <div className="flex items-center justify-end min-w-[70px] sm:min-w-[90px]">
          {giftDedication ? (
            <button
              type="button"
              onClick={() => setShowDedicationModal(true)}
              aria-label="View personal gift message"
              title="View personal gift message"
              className="cursor-pointer inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6C79C]/55 bg-black/50 backdrop-blur-md text-[#F3DEC0] shadow-[0_4px_16px_rgba(0,0,0,0.45)] hover:bg-[#E6C79C]/20 hover:border-[#E6C79C]/85 active:scale-95 transition-all duration-200"
            >
              <Gift size={16} strokeWidth={1.8} aria-hidden="true" />
            </button>
          ) : (
            <div className="w-9" />
          )}
        </div>
      </header>

      {/* Center Typography (Rendered ONLY for text-only quotes with actual text, or clean fallback if unavailable) */}
      <main className="relative z-10 flex-1 w-full h-full flex flex-col justify-center items-center text-center px-4 sm:px-8 pt-20 pb-36 sm:pt-24 sm:pb-40 my-auto pointer-events-none">
        {quoteRenderMode === "text" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={isRevealed ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-center items-center max-w-xl mx-auto w-full px-5 py-6 sm:px-8 sm:py-8 rounded-xl bg-neutral-950/25 backdrop-blur-xs border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.6)] pointer-events-auto"
          >
            {/* Elegant Golden Heart Separator */}
            <div className="mb-3.5 sm:mb-5 flex items-center justify-center opacity-90 shrink-0">
              <div className="h-px w-8 sm:w-12 bg-gradient-to-r from-transparent to-amber-400/80" />
              <Heart size={14} className="mx-2 text-amber-400 fill-amber-400/50 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
              <div className="h-px w-8 sm:w-12 bg-gradient-to-l from-transparent to-amber-400/80" />
            </div>

            {/* Quote Body Text with sleek scroll container */}
            {quoteText && (
              <div className="max-h-[38vh] sm:max-h-[46vh] w-full overflow-y-auto overscroll-contain px-2 pr-2.5 text-center [scrollbar-width:thin] [scrollbar-color:rgba(198,146,45,0.4)_transparent]">
                <h1 className="text-white text-[19px] sm:text-[24px] md:text-[28px] leading-[1.38] sm:leading-[1.4] font-serif font-normal drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] tracking-tight sm:tracking-normal max-w-lg mx-auto break-words whitespace-pre-wrap">
                  &ldquo;{quoteText}&rdquo;
                </h1>
              </div>
            )}

            {/* Author Credit — Anchored directly below quote */}
            {quoteAuthor && (
              <div className="mt-4 sm:mt-5 flex items-center justify-center gap-2 shrink-0">
                <div className="h-px w-4 sm:w-6 bg-amber-400/40" />
                <p className="text-[#f3d6a0] text-xs sm:text-sm font-medium tracking-widest uppercase drop-shadow-md">
                  {quoteAuthor}
                </p>
                <div className="h-px w-4 sm:w-6 bg-amber-400/40" />
              </div>
            )}
          </motion.div>
        )}
        {quoteRenderMode === "unavailable" && isRevealed && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-center items-center max-w-md mx-auto w-full px-6 py-6 rounded-xl bg-neutral-950/60 backdrop-blur-md border border-white/15 shadow-[0_8px_32px_rgba(0,0,0,0.6)] pointer-events-auto"
          >
            <p className="text-white/90 text-base font-medium mb-1.5">
              Quote content is currently unavailable
            </p>
            <p className="text-white/60 text-xs sm:text-sm font-light leading-relaxed">
              Please refresh this page or scan your MyInspireTag again.
            </p>
          </motion.div>
        )}
      </main>

      {/* Floating Bottom Section: Gift Banners, Liquid Glass Action Bar, & Sign-in status */}
      <footer className="absolute bottom-0 inset-x-0 z-20 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] flex flex-col items-center pointer-events-auto">
        <div className="w-full max-w-md mx-auto">
          {/* Gift Claim Banner */}
          {isGiftClaimable && (
            <div className="w-full mb-2.5 rounded-2xl border border-white/15 bg-neutral-950/85 backdrop-blur-xl saturate-150 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.6)] animate-in fade-in duration-300">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#F3DEC0] border border-white/15 shadow-inner">
                  <Gift className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-white tracking-tight leading-snug">
                    Gifted MyInspireTag
                  </h4>
                  <p className="text-[10.5px] text-white/75 truncate">
                    {user ? "Add this tag to your account" : "Sign in to claim this tag"}
                  </p>
                </div>
                <button
                  onClick={handleClaimGift}
                  disabled={isClaiming}
                  className="shrink-0 rounded-full bg-[#EFE7DC] hover:bg-[#F3DEC0] active:scale-95 text-[#1A1714] border border-[#D6B98C]/50 px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-all duration-150 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C79C]/60"
                >
                  {isClaiming ? "Claiming..." : user ? "Claim Gift" : "Sign In"}
                </button>
              </div>
            </div>
          )}

          {/* Buyer Viewing Own Unclaimed Gift Tag Notice */}
          {isGift && isGiftBuyer && !isAlreadyOwned && !isClaimed && data?.gift?.giftStatus !== "claimed" && (
            <div className="w-full mb-2.5 rounded-xl border border-white/15 bg-neutral-950/85 backdrop-blur-xl px-3.5 py-2 shadow-xl flex items-center justify-center gap-2 animate-in fade-in duration-300">
              <Gift className="h-4 w-4 text-[#E6C79C] shrink-0" />
              <p className="text-xs font-medium text-white/90">
                Gift Tag · Awaiting recipient claim
              </p>
            </div>
          )}

          {/* Gift Claimed Status */}
          {isGift && !isAlreadyOwned && (isClaimed || data?.gift?.giftStatus === "claimed") && !isGiftClaimable && (
            <div className="w-full mb-2.5 rounded-xl border border-emerald-400/30 bg-emerald-950/80 backdrop-blur-xl px-3.5 py-1.5 shadow-xl flex items-center justify-between gap-2 animate-in fade-in duration-300">
              <div className="flex items-center gap-2 min-w-0">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <p className="text-xs font-medium text-emerald-200 truncate">
                  {isClaimed ? "This MyInspireTag is registered to your account!" : "Gift Claimed · MyInspireTag"}
                </p>
              </div>
              {isClaimed && (
                <button
                  onClick={() => router.push("/dashboard/user")}
                  className="shrink-0 rounded-md bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/40 text-emerald-100 px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Dashboard →
                </button>
              )}
            </div>
          )}

          {/* Repeat Scan Notice (Auto-dismisses after 4s or on close so it does not obstruct view) */}
          <AnimatePresence>
            {showUnlockedNotice &&
              Boolean(
                !quoteData?.canReveal &&
                  (quoteData?.isAlreadyUnlockedToday ||
                    quoteData?.latestQuote?.isAlreadyUnlockedToday ||
                    quoteData?.message ||
                    quoteData?.latestQuote?.message)
              ) && (
                <motion.div
                  key="unlocked-notice"
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="w-full mb-2.5 rounded-2xl border border-white/15 bg-neutral-950/90 backdrop-blur-xl px-3.5 py-2 shadow-lg flex items-center justify-between gap-2.5 text-center"
                >
                  <div className="flex items-center gap-2 flex-1 justify-center min-w-0">
                    <Sparkles className="h-3.5 w-3.5 text-[#E6C79C] shrink-0" />
                    <p className="text-[11.5px] text-white/85 font-light truncate sm:whitespace-normal">
                      {quoteData?.message ||
                        quoteData?.latestQuote?.message ||
                        "Today's quote has already been unlocked. Come back tomorrow!"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowUnlockedNotice(false)}
                    className="text-white/50 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                    aria-label="Dismiss notice"
                  >
                    <X size={13} />
                  </button>
                </motion.div>
              )}
          </AnimatePresence>

          {/* Liquid Glass Floating Action Card (Neutral Dark Glassmorphism) */}
          <div className="mx-auto flex max-w-[340px] items-center justify-around rounded-xl border border-white/15 bg-neutral-950/85 backdrop-blur-xl saturate-150 px-3.5 py-2.5 sm:max-w-sm sm:px-4 sm:py-3 shadow-[0_16px_40px_rgba(0,0,0,0.7)] ring-1 ring-black/40">
            {/* Save button */}
            <button
              onClick={handleFavoriteClick}
              disabled={favoriteLoading || !canFavorite}
              className="flex flex-col items-center gap-1 text-white/85 hover:text-white transition-all active:scale-95 disabled:opacity-40 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg px-1"
              aria-label={saved ? "Saved to favorites" : "Save quote"}
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-all duration-200 ${
                  saved
                    ? "bg-[#EFE7DC]/20 border-[#E6C79C] text-[#F3DEC0] shadow-sm"
                    : "border-white/20 bg-white/10 hover:border-white/40 hover:bg-white/15 text-white/95 group-hover:scale-105 shadow-sm"
                }`}
              >
                <Heart size={16} className={saved ? "fill-current text-[#F3DEC0]" : ""} />
              </div>
              <span className={`text-[10px] sm:text-[11px] font-medium tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${saved ? "text-[#F3DEC0]" : "text-white/85 group-hover:text-white"}`}>
                {saved ? "Saved" : "Save"}
              </span>
            </button>

            {/* Share button */}
            <button
              onClick={handleShare}
              className="flex flex-col items-center gap-1 text-white/85 hover:text-white transition-all active:scale-95 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg px-1"
              aria-label="Share quote"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-white/20 bg-white/10 hover:border-white/40 hover:bg-white/15 text-white/95 group-hover:scale-105 transition-all duration-200 shadow-sm">
                <Share2 size={16} />
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium tracking-wide text-white/85 group-hover:text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                Share
              </span>
            </button>

            {/* Reflect button */}
            <button
              onClick={handleReflect}
              className="flex flex-col items-center gap-1 text-white/85 hover:text-white transition-all active:scale-95 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg px-1"
              aria-label="Write a reflection"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-white/20 bg-white/10 hover:border-white/40 hover:bg-white/15 text-white/95 group-hover:scale-105 transition-all duration-200 shadow-sm">
                <BookOpen size={16} />
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium tracking-wide text-white/85 group-hover:text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                Reflect
              </span>
            </button>

            {/* Collection button */}
            <button
              onClick={() => (user ? router.push("/dashboard/user/favorites") : goToAuth("login"))}
              className="flex flex-col items-center gap-1 text-white/85 hover:text-white transition-all active:scale-95 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg px-1"
              aria-label="View collection"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-white/20 bg-white/10 hover:border-white/40 hover:bg-white/15 text-white/95 group-hover:scale-105 transition-all duration-200 shadow-sm">
                <Sparkles size={16} />
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium tracking-wide text-white/85 group-hover:text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                Collection
              </span>
            </button>
          </div>

          {/* Plus multi-reveal CTA: reopen reveal selector without consuming a reveal */}
          {quoteData?.isSubscriber &&
            quoteData?.canReveal &&
            (quoteData?.remainingQuotesToday ?? 0) > 0 &&
            !isPersonalMessage && (
              <div className="mt-2.5 text-center">
                <button
                  type="button"
                  onClick={() => setIsRevealed(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#EFE7DC] hover:bg-[#F3DEC0] text-[#1A1714] border border-[#D6B98C]/60 active:scale-95 text-xs font-semibold transition cursor-pointer shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C79C]/60"
                >
                  <Sparkles size={12} />
                  <span>
                    Reveal New Quote ({quoteData.remainingQuotesToday} of {quoteData.dailyLimit || 3} left)
                  </span>
                </button>
              </div>
            )}

          {!user && (
            <div className="mt-2.5 text-center">
              <button
                onClick={() => goToAuth("login")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-neutral-950/75 hover:bg-neutral-900/90 backdrop-blur-md border border-white/20 hover:border-white/35 text-xs text-white/90 hover:text-white transition-all font-medium cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <Sparkles size={11} className="text-[#E6C79C]" />
                <span>Sign in to save quotes to your collection</span>
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* Auth Modal */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center px-4 pb-4 sm:pb-0"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-neutral-950 border border-white/15 p-6 shadow-2xl relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 duration-300 text-white"
          >
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute right-4 top-4 text-white/50 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-full p-1"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="flex justify-center mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 border border-white/15 text-[#F3DEC0]">
                <Sparkles size={20} />
              </div>
            </div>

            <h3 id="auth-modal-title" className="text-[17px] font-semibold text-white text-center mb-1">
              Create an account to save this
            </h3>
            <p className="text-[13px] text-neutral-400 text-center mb-4 leading-relaxed font-light">
              Save quotes to your collection, track your inspiration history, and more — for free.
            </p>

            {quoteText && (
              <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 mb-5">
                <p className="text-[13px] text-white/85 italic text-center line-clamp-2">&ldquo;{quoteText}&rdquo;</p>
              </div>
            )}

            <button
              onClick={() => goToAuth("register")}
              className="w-full h-11 rounded-full bg-[#EFE7DC] hover:bg-[#F3DEC0] border border-[#D6B98C]/60 text-[#1A1714] text-sm font-semibold shadow-lg active:scale-[0.98] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C79C]/60"
            >
              Create Account — It&apos;s Free
            </button>

            <p className="mt-3.5 text-center text-[13px] text-neutral-400 font-light">
              Already have an account?{" "}
              <button
                onClick={() => goToAuth("login")}
                className="font-medium text-white underline underline-offset-2 hover:text-[#F3DEC0] transition-colors cursor-pointer"
              >
                Log in
              </button>
            </p>
          </div>
        </div>
      )}

      {/* Reflect "Coming Soon" Modal (accessible to both guests and signed-in users) */}
      {showReflectModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center px-4 pb-4 sm:pb-0"
          onClick={() => setShowReflectModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reflect-coming-soon-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-neutral-950 border border-white/15 p-6 shadow-2xl relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 duration-300 text-white"
          >
            <button
              type="button"
              onClick={() => setShowReflectModal(false)}
              className="absolute right-4 top-4 text-white/50 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-full p-1"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="flex justify-center mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 border border-white/15 text-[#F3DEC0]">
                <BookOpen size={20} />
              </div>
            </div>

            <h3 id="reflect-coming-soon-title" className="text-[18px] font-semibold text-white text-center mb-2">
              Coming Soon
            </h3>
            <p className="text-[13px] text-neutral-400 text-center mb-6 leading-relaxed font-light">
              The Reflection Journal is on its way. Soon, you&apos;ll be able to capture your thoughts and personal reflections alongside your inspiration.
            </p>

            <button
              type="button"
              onClick={() => setShowReflectModal(false)}
              className="w-full h-11 rounded-full bg-[#EFE7DC] hover:bg-[#F3DEC0] border border-[#D6B98C]/60 text-[#1A1714] text-sm font-semibold shadow-lg active:scale-[0.98] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C79C]/60"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Unified Share Quote Modal (lazy-loaded on first open) */}
      {isShareOpen && (
        <ShareQuoteModal
          isOpen={isShareOpen}
          onClose={closeShare}
          quoteData={shareData}
        />
      )}

      {/* Branded ~2s Reveal Transition */}
      <RevealTransition isVisible={showRevealTransition} message="A moment for you" />

      {/* How It Works Modal (lazy-loaded when opened) */}
      {showHowItWorks && (
        <HowItWorksModal isOpen={showHowItWorks} onClose={() => setShowHowItWorks(false)} />
      )}

      {/* Persistent Gift Dedication Modal */}
      <GiftDedicationCard
        isOpen={showDedicationModal && Boolean(giftDedication)}
        onClose={() => setShowDedicationModal(false)}
        senderName={
          giftDedication?.senderName ||
          giftDedication?.giftSenderName ||
          giftDedication?.author ||
          activeQuote?.author ||
          quoteAuthor ||
          "A Loved One"
        }
        message={
          giftDedication?.text ||
          giftDedication?.message ||
          giftDedication?.giftMessage ||
          giftDedication?.quote ||
          quoteData?.personalMessage ||
          data?.personalMessage ||
          quoteData?.gift?.giftMessage ||
          data?.gift?.giftMessage ||
          activeQuote?.quote ||
          activeQuote?.text ||
          quoteText ||
          quoteData?.quote ||
          quoteData?.text ||
          data?.quote ||
          data?.text ||
          ""
        }
        dedicationData={giftDedication}
        giftDedication={giftDedication}
        activeQuote={activeQuote}
        data={quoteData || data}
        quoteText={quoteText || ""}
        text={quoteText || ""}
        quote={quoteText || ""}
        onSave={handleFavoriteDedication}
        isSaved={dedicationSaved}
        isSaving={dedicationFavoriteLoading}
      />
    </div>
  );
}