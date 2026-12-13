'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Eye, Share2, Quote as QuoteIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import FloatingQuoteControls from '@/components/public/quote/FloatingQuoteControls';
import {
  DASHBOARD_CARD_SURFACE,
  DASHBOARD_CARD_SHADOW,
  DASHBOARD_CARD_HOVER,
} from '@/components/dashboard/shared/DashboardCard';
import {
  resolveQuoteArtwork,
  resolveQuoteDisplayAuthor,
  resolveQuoteAudioTrack,
  detectImageOrientation,
} from '@/lib/utils/quoteArtwork.utils';

const CARD_SURFACE = `${DASHBOARD_CARD_SURFACE} ${DASHBOARD_CARD_SHADOW}`;

/**
 * Scan History Card — collectible card
 * Shares the Overview card DNA (surface, shadows, chips, typography).
 */
export default function ScanHistoryCard({
  item,
  onViewDetail,
  view = 'grid',
}) {
  const quote = item?.quote;
  const category = quote?.category || (typeof item?.category === 'object' ? item.category?.slug : item?.category) || 'motivation';
  const categoryLabel = getCategoryLabel(category);
  const chip = getCategoryChipTheme(category);
  const quoteText = quote?.text || (item?.category === 'personal' ? 'Personal Message' : 'Inspiration Quote');
  const displayAuthor = resolveQuoteDisplayAuthor(quote, categoryLabel);
  const {
    mobileSrc,
    desktopSrc,
    hasRenderedArtwork,
    knownOrientation,
  } = resolveQuoteArtwork(quote);
  const audioTrack = resolveQuoteAudioTrack(quote);
  const backgroundImage = desktopSrc || resolveBackgroundImage(category);

  const [detectedOrientation, setDetectedOrientation] = useState(null);
  const isPortraitArtwork =
    hasRenderedArtwork && (knownOrientation || detectedOrientation) === 'portrait';

  const handleImageLoad = (e) => {
    const img = e.currentTarget;
    const orientation = detectImageOrientation(img?.naturalWidth, img?.naturalHeight);
    if (orientation) setDetectedOrientation(orientation);
  };

  const revealTimestamp = item?.receivedAt || item?.revealedAt || item?.createdAt;
  const formattedDate = revealTimestamp
    ? format(new Date(revealTimestamp), 'MMM d, yyyy')
    : '';
  const formattedTime = revealTimestamp
    ? format(new Date(revealTimestamp), 'h:mm a')
    : '';

  const { isShareOpen, shareData, closeShare, shareQuote } = useShareQuote();

  const handleShare = (e) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    shareQuote({
      quoteId: quote?._id,
      text: quoteText,
      author: displayAuthor || undefined,
      category,
      imageUrl: backgroundImage,
    });
  };

  const handleView = (e) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    onViewDetail(item);
  };

  if (view === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`group flex flex-col gap-4 border ${CARD_SURFACE} p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-[0_20px_40px_-16px_rgb(0_0_0/0.5)] sm:flex-row sm:items-center`}
      >
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-medium text-foreground">
            &ldquo;{quoteText}&rdquo;
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {displayAuthor && (
              <span className="text-xs text-foreground-tertiary">
                {displayAuthor}
              </span>
            )}
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${chip.border} ${chip.bg} ${chip.text} ${chip.lightText}`}>
              {categoryLabel}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-foreground-tertiary">
              <Calendar className="h-3 w-3" />
              {formattedDate} at {formattedTime}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <FavoriteButton
            id={quote?._id}
            type="quote"
            size="sm"
            variant="ghost"
            className="h-8 w-8 text-foreground-tertiary hover:text-foreground hover:bg-muted/50"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={handleShare}
            className="h-8 w-8 cursor-pointer text-foreground-tertiary hover:text-foreground hover:bg-muted/50"
          >
            <Share2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleView}
            className="h-8 w-8 cursor-pointer text-foreground-tertiary hover:text-foreground hover:bg-muted/50"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      </motion.div>
    );
  }

  // Grid view — matches Collection (FavoriteCard) visual design and interaction pattern
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.015, y: -4 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`group relative overflow-hidden ${CARD_SURFACE} ${DASHBOARD_CARD_HOVER} transition-all duration-300 ${
        hasRenderedArtwork
          ? isPortraitArtwork
            ? 'mx-auto w-full max-w-[340px] flex flex-col'
            : 'w-full flex flex-col'
          : 'w-full h-52 sm:h-56 flex flex-col justify-between'
      }`}
    >
      {/* Clickable artwork area — opens detail modal */}
      <div
        className={`relative cursor-pointer ${
          hasRenderedArtwork
            ? 'w-full overflow-hidden'
            : 'flex-1 w-full bg-cover bg-center'
        }`}
        style={
          hasRenderedArtwork
            ? undefined
            : backgroundImage
              ? { backgroundImage: `url(${backgroundImage})` }
              : { background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e293b 100%)' }
        }
        onClick={() => onViewDetail(item)}
      >
        {hasRenderedArtwork && (
          <picture className="block w-full">
            {mobileSrc && <source media="(max-width: 639px)" srcSet={mobileSrc} />}
            <img
              src={desktopSrc || mobileSrc}
              alt={quoteText}
              loading="lazy"
              onLoad={handleImageLoad}
              className="block w-full h-auto transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            />
          </picture>
        )}

        {!hasRenderedArtwork && (
          <>
            {/* Cinematic gradient stack — dark mode only, for text readability */}
            <div className="absolute inset-0 hidden bg-gradient-to-b from-black/25 via-black/10 to-black/45 dark:block" />
            <div
              className="pointer-events-none absolute inset-0 hidden dark:block"
              style={{
                background:
                  'radial-gradient(ellipse 90% 80% at 50% 0%, rgba(0,0,0,0.2) 0%, transparent 60%)',
              }}
            />
            {/* Light-mode warm ivory wash — blends the photo into the Summary-card surface */}
            <div className="pointer-events-none absolute inset-0 light:bg-gradient-to-b light:from-[#FDFBF6]/40 light:via-[#F8F2E7]/35 light:to-[#FBF7EF]/85" />
          </>
        )}

        {/* Top overlay — matches Collection (Author left, Audio + Category right) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-3 flex items-start justify-between gap-2">
          {displayAuthor ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-md light:border-[#E8DFCE]/80 light:bg-white/70 light:text-[#4A3C2D]">
              {displayAuthor}
            </span>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1.5">
            {audioTrack?.source && (
              <div className="pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                <VisualQuoteAudioPlayer track={audioTrack} compact />
              </div>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize backdrop-blur-md shadow-sm ${chip.border} ${chip.bg} ${chip.text} ${chip.lightText}`}
            >
              {categoryLabel}
            </span>
          </div>
        </div>

        {/* Quote text overlay — only for legacy/background-only quotes without embedded rendered artwork */}
        {!hasRenderedArtwork && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 py-10 pt-14">
            <div className="text-center">
              <QuoteIcon className="mx-auto mb-2 h-4 w-4 text-white/60 dark:text-white/60 light:text-[#8A7558]" strokeWidth={2} />
              <p className="line-clamp-4 text-[15px] font-medium leading-[1.6] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] dark:text-white dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] light:text-[#201A15] light:drop-shadow-none">
                &ldquo;{quoteText}&rdquo;
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom hover action bar — matches Collection (FloatingQuoteControls) while preserving Latest Quotes actions */}
      <FloatingQuoteControls
        quoteId={quote?._id}
        onShare={handleShare}
        onViewDetail={() => onViewDetail(item)}
        showFavorite={true}
        showCollection={false}
        customLeftContent={
          formattedDate ? (
            <span className="truncate text-[10px] sm:text-[11px] font-semibold text-[#18181B] select-none">
              {formattedDate}
            </span>
          ) : null
        }
      />

      {/* Unified Share Quote Modal — mount only when opened */}
      {isShareOpen && (
        <ShareQuoteModal
          isOpen={isShareOpen}
          onClose={closeShare}
          quoteData={shareData}
        />
      )}
    </motion.div>
  );
}
