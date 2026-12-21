'use client';

import { memo, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Share2, Copy, Quote as QuoteIcon, Monitor, Smartphone } from 'lucide-react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import FavoriteButton from '@/components/ui/FavoriteButton';
import { format } from 'date-fns';
import {
  getCategoryChipTheme,
  getCategoryLabel,
  resolveBackgroundImage,
} from '@/components/public/quote/category';
import useShareQuote from '@/hooks/useShareQuote';
import ShareQuoteModal from '@/components/public/quote/ShareQuoteModal';
import VisualQuoteAudioPlayer from '@/components/public/quote/VisualQuoteAudioPlayer';
import { stopAllAudio } from '@/lib/audioCoordinator';
import { lockBodyScroll } from '@/lib/scrollLock';
import {
  resolveQuoteArtwork,
  resolveQuoteDisplayAuthor,
  resolveQuoteAudioTrack,
  detectImageOrientation,
} from '@/lib/utils/quoteArtwork.utils';
import { extractQuoteTextWithOcrFallback } from '@/lib/utils/quoteOcr.utils';

// Light, cheap entrance — no spring physics, no layout thrash.
const BACKDROP_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

const PANEL_VARIANTS = {
  hidden: { opacity: 0, scale: 0.97, y: 12 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.2, ease: 'easeOut' },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 8,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
};

/**
 * Scan History Detail Modal
 * Optimized: cheap tween animations, lighter backdrop, memoized content.
 * Functionality preserved (Escape, focus trap, scroll lock, portal, actions).
 */
function ScanHistoryDetailModal({ isOpen, onClose, data, variant = 'user' }) {
  const isAdmin = variant === 'admin';
  const modalRef = useRef(null);
  const { isShareOpen, shareData, closeShare, shareQuote } = useShareQuote();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Synchronously stop all playing audio on modal close
  const handleClose = useCallback(() => {
    stopAllAudio();
    if (onClose) onClose();
  }, [onClose]);

  // Handle escape key + body scroll lock and silence audio on state flip
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };

    let releaseScrollLock = null;
    if (isOpen) {
      stopAllAudio();
      document.addEventListener('keydown', handleEscape);
      releaseScrollLock = lockBodyScroll();
    }

    return () => {
      stopAllAudio();
      document.removeEventListener('keydown', handleEscape);
      releaseScrollLock?.();
    };
  }, [isOpen, handleClose]);

  // Focus trap
  useEffect(() => {
    if (isOpen && modalRef.current) {
      modalRef.current.focus();
    }
  }, [isOpen]);

  const quote = data?.quote;
  const category = quote?.category || (typeof data?.category === 'object' ? data.category?.slug : data?.category) || 'motivation';
  const categoryLabel = getCategoryLabel(category);
  const chip = getCategoryChipTheme(category);
  const chipClass = `${chip.border} ${chip.bg} ${chip.text} ${chip.lightText}`.trim();
  const quoteText = quote?.text || (data?.category === 'personal' ? 'Personal Message' : 'Inspiration Quote');
  const displayAuthor = resolveQuoteDisplayAuthor(quote, categoryLabel);
  const {
    mobileArtwork,
    desktopArtwork,
    mobileSrc,
    desktopSrc,
    hasRenderedArtwork,
    knownOrientation,
  } = resolveQuoteArtwork(quote);
  const backgroundImage = desktopSrc || resolveBackgroundImage(category);
  const hasBothVersions = Boolean(desktopArtwork && mobileArtwork);

  const [detectedOrientation, setDetectedOrientation] = useState(null);
  const [isCopying, setIsCopying] = useState(false);
  const [adminViewMode, setAdminViewMode] = useState(desktopArtwork ? 'desktop' : 'mobile');

  useEffect(() => {
    setDetectedOrientation(null);
    setAdminViewMode(desktopArtwork ? 'desktop' : 'mobile');
  }, [desktopSrc, mobileSrc, desktopArtwork, mobileArtwork]);

  const effectiveAdminMode =
    adminViewMode === 'mobile' && mobileArtwork
      ? 'mobile'
      : desktopArtwork
      ? 'desktop'
      : 'mobile';

  const activeAdminSrc =
    effectiveAdminMode === 'mobile'
      ? mobileArtwork || desktopArtwork || mobileSrc
      : desktopArtwork || mobileArtwork || desktopSrc;

  const isPortraitArtwork =
    hasRenderedArtwork &&
    (isAdmin
      ? effectiveAdminMode === 'mobile' ||
        (effectiveAdminMode === 'desktop' && detectedOrientation === 'portrait')
      : (knownOrientation || detectedOrientation) === 'portrait');

  const handleImageLoad = (e) => {
    const img = e.currentTarget;
    const orientation = detectImageOrientation(img?.naturalWidth, img?.naturalHeight);
    if (orientation) setDetectedOrientation(orientation);
  };

  // Extract optional audio track from historical quote payload
  const audioTrack = useMemo(() => resolveQuoteAudioTrack(quote), [quote]);

  const revealTimestamp = data?.receivedAt || data?.revealedAt || data?.createdAt;
  const formattedDate = revealTimestamp
    ? format(new Date(revealTimestamp), 'MMM d, yyyy')
    : '';

  if (!isOpen || !data || !mounted) return null;

  const handleShare = () => {
    shareQuote({
      quoteId: quote?._id,
      text: quoteText,
      author: displayAuthor || undefined,
      category,
      imageUrl: backgroundImage,
    });
  };

  const handleCopy = async () => {
    if (isCopying) return;
    setIsCopying(true);
    try {
      const actualQuoteText = await extractQuoteTextWithOcrFallback(quote, {
        categoryLabel,
      });
      if (!actualQuoteText) {
        toast.error('Quote text could not be extracted from this artwork.');
        return;
      }
      if (!navigator.clipboard?.writeText) {
        toast.error('Clipboard access is unavailable in this browser.');
        return;
      }
      await navigator.clipboard.writeText(actualQuoteText);
      toast.success('Quote copied!');
    } catch {
      toast.error('Quote text could not be extracted from this artwork.');
    } finally {
      setIsCopying(false);
    }
  };

  return createPortal(
    <>
      <AnimatePresence>
        <motion.div
          key={data?._id || quote?._id || 'scan-history-detail-modal'}
          variants={BACKDROP_VARIANTS}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/85 backdrop-blur-md p-3 sm:p-6 pb-[calc(4rem+env(safe-area-inset-bottom,0px)+24px)] sm:pb-6 flex flex-col items-center justify-start sm:justify-center"
        onClick={handleClose}
      >
        <motion.div
          ref={modalRef}
          variants={PANEL_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          className={`my-auto relative w-full ${
            hasRenderedArtwork
              ? isPortraitArtwork
                ? 'max-w-[380px] sm:max-w-[420px]'
                : 'max-w-3xl'
              : 'max-w-xl'
          } rounded-xl overflow-hidden border border-white/15 bg-card shadow-2xl flex flex-col items-center justify-center shrink-0`}
          onClick={(e) => e.stopPropagation()}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Quote detail"
        >
          {/* Top Overlay: Glass Floating Header Controls — matches Collection modal */}
          <div className="absolute top-0 inset-x-0 z-30 p-4 sm:p-5 flex items-center justify-between pointer-events-none bg-gradient-to-b from-black/85 via-black/40 to-transparent">
            {/* Badges on Top-Left */}
            <div className="pointer-events-auto flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 px-3 py-1 text-[11px] font-semibold capitalize tracking-wide text-white backdrop-blur-md shadow-md ${chip.border} ${chip.bg} ${chip.text}`}
              >
                {categoryLabel}
              </span>
              {displayAuthor && (
                <span className="inline-flex items-center rounded-full border border-white/20 bg-black/40 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md shadow-md">
                  {displayAuthor}
                </span>
              )}
            </div>

            {/* Audio Player + Close Button Top-Right */}
            <div className="pointer-events-auto flex items-center gap-2">
              {audioTrack?.source && (
                <VisualQuoteAudioPlayer track={audioTrack} compact />
              )}
              <button
                onClick={handleClose}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white/90 backdrop-blur-md transition-all hover:bg-white/20 hover:text-white hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Immersive Centerstage Artwork (or legacy background + quote text) */}
          {hasRenderedArtwork ? (
            <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
              {isAdmin ? (
                <img
                  src={activeAdminSrc}
                  alt={quoteText}
                  onLoad={handleImageLoad}
                  className="block w-full h-auto sm:max-h-[82vh] object-contain select-none transition-transform duration-300"
                />
              ) : (
                <picture className="block w-full">
                  {mobileSrc && <source media="(max-width: 639px)" srcSet={mobileSrc} />}
                  <img
                    src={desktopSrc || mobileSrc}
                    alt={quoteText}
                    onLoad={handleImageLoad}
                    className="block w-full h-auto sm:max-h-[82vh] object-contain select-none transition-transform duration-300"
                  />
                </picture>
              )}
            </div>
          ) : (
            <div
              className="relative min-h-[380px] sm:min-h-[420px] w-full bg-cover bg-center flex items-center justify-center px-6 py-20 sm:px-10"
              style={
                backgroundImage
                  ? { backgroundImage: `url(${backgroundImage})` }
                  : { background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e293b 100%)' }
              }
            >
              <div className="absolute inset-0 bg-black/55" />
              <div className="relative z-10 text-center max-w-md mx-auto">
                <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-md border border-emerald-500/25 bg-emerald-500/15 shadow-[0_0_20px_-4px_rgba(52,211,153,0.3)] backdrop-blur-sm">
                  <QuoteIcon className="h-5 w-5 text-emerald-400" />
                </div>
                <p className="text-xl leading-[1.55] font-medium text-white sm:text-[22px]">
                  &ldquo;{quoteText}&rdquo;
                </p>
                {displayAuthor && (
                  <p className="mt-3 text-sm font-medium text-amber-300">
                    — {displayAuthor} —
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Bottom Overlay: Glass Floating Actions — User Dashboard only */}
          {!isAdmin && (
            <div className="absolute bottom-0 inset-x-0 z-30 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 pointer-events-none bg-gradient-to-t from-black/90 via-black/50 to-transparent">
              {/* Revealed Date Left */}
              {formattedDate ? (
                <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white/80 backdrop-blur-md shadow-md">
                  <Calendar size={13} className="opacity-75" />
                  <span>Revealed {formattedDate}</span>
                </div>
              ) : (
                <div />
              )}

              {/* Floating Glass Action Buttons Right */}
              <div className="pointer-events-auto flex items-center gap-2">
                <FavoriteButton
                  id={quote?._id}
                  type="quote"
                  size="sm"
                  showText={true}
                  activeText="Saved"
                  inactiveText="Save"
                  className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
                />
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share"
                  className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
                >
                  <Share2 size={13} />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={isCopying}
                  aria-label="Copy"
                  className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-105 active:scale-95 cursor-pointer shadow-lg disabled:opacity-60 disabled:cursor-wait"
                >
                  <Copy size={13} />
                  <span>{isCopying ? 'Extracting...' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Admin-only Desktop / Mobile Switcher (only when both artwork versions exist) */}
        {isAdmin && hasBothVersions && (
          <div
            role="group"
            aria-label="Switch artwork version"
            onClick={(e) => e.stopPropagation()}
            className="mt-3 inline-flex items-center rounded-full border border-white/20 bg-black/60 p-1 backdrop-blur-md shadow-lg"
          >
            <button
              type="button"
              onClick={() => setAdminViewMode('desktop')}
              aria-pressed={effectiveAdminMode === 'desktop'}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                effectiveAdminMode === 'desktop'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Monitor size={13} />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setAdminViewMode('mobile')}
              aria-pressed={effectiveAdminMode === 'mobile'}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                effectiveAdminMode === 'mobile'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile</span>
            </button>
          </div>
        )}
      </motion.div>

      </AnimatePresence>

      {/* Unified Share Quote Modal — outside AnimatePresence so it never collides with modal keys */}
      {isShareOpen && (
        <ShareQuoteModal
          isOpen={isShareOpen}
          onClose={closeShare}
          quoteData={shareData}
        />
      )}
    </>,
    document.body
  );
}

export default memo(ScanHistoryDetailModal);
