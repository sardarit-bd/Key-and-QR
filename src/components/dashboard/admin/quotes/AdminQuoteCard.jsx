'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Link2,
  QrCode,
  Users,
  MoreVertical,
  Copy,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Play,
  Pause,
  Volume2,
  Loader2,
  AlertCircle,
  Eye,
  PenSquare,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { getCategoryBadgeClass, getCategoryLabel } from '@/components/public/quote/category';
import { STOP_ALL_AUDIO_EVENT, stopAllAudio } from '@/lib/audioCoordinator';
import { resolveAdminQuoteCardData } from './adminQuoteCard.utils';

function formatAudioTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function QuoteCardAudioPlayer({ quoteId, audioUrl, audioTitle }) {
  const audioId = `admin-quote-audio-${quoteId}`;
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const handleStopAll = (event) => {
      if (event?.detail?.exceptId !== audioId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };

    window.addEventListener(STOP_ALL_AUDIO_EVENT, handleStopAll);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, handleStopAll);
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.src = '';
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [audioId]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    setHasError(false);
    setIsLoading(true);
    stopAllAudio(audioId);

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setHasError(true);
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  }, [audioId, audioUrl, isPlaying]);

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex items-center gap-2.5 rounded-md border border-border/80 bg-muted/35 px-2.5 py-1.5 max-w-full sm:max-w-md">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="none"
        data-audio-id={audioId}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setHasError(true);
          setIsLoading(false);
          setIsPlaying(false);
        }}
      />

      <button
        type="button"
        onClick={togglePlay}
        disabled={isLoading}
        aria-label={isPlaying ? `Pause ${audioTitle}` : `Play ${audioTitle}`}
        className={`h-7 w-7 shrink-0 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
          isPlaying
            ? 'bg-primary text-primary-foreground hover:bg-primary/90'
            : 'bg-background border border-border text-foreground hover:bg-muted'
        }`}
      >
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isPlaying ? (
          <Pause className="w-3.5 h-3.5" />
        ) : (
          <Play className="w-3.5 h-3.5 ml-0.5" />
        )}
      </button>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground truncate">
            {hasError ? (
              <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            ) : (
              <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isPlaying ? 'text-primary' : 'text-foreground-secondary'}`} />
            )}
            <span className="truncate">
              {hasError ? 'Audio unavailable' : audioTitle}
            </span>
          </span>
          <span className="text-[11px] text-foreground-secondary tabular-nums shrink-0">
            {isPlaying || currentTime > 0
              ? `${formatAudioTime(currentTime)}${duration > 0 ? ` / ${formatAudioTime(duration)}` : ''}`
              : duration > 0
              ? formatAudioTime(duration)
              : 'Audio'}
          </span>
        </div>

        <div className="h-1 w-full rounded-full bg-border/70 overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function AdminQuoteCard({
  quote,
  summary = { tagCount: 0, userCount: 0, totalCount: 0 },
  onAssign,
  onView,
  onOpenPreview,
  onToggleHero,
  onDuplicate,
  onToggleActive,
  onDelete,
}) {
  const [imgError, setImgError] = useState(false);
  const qId = (quote._id || quote.id)?.toString();
  const categoryLabel = quote.category ? getCategoryLabel(quote.category) : '';
  const cardData = resolveAdminQuoteCardData(quote, categoryLabel);
  const showArtworkImg = cardData.hasArtwork && !imgError;

  return (
    <article className="group bg-card border border-border/80 rounded-xl p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-border transition-all duration-200 flex flex-col lg:flex-row gap-4 sm:gap-5 items-stretch lg:items-center justify-between">
      {/* LEFT: Clean Artwork Preview (preserves original aspect ratio, no cropping/overlay) */}
      <button
        type="button"
        onClick={() => onView(quote)}
        aria-label={`View quote artwork: ${cardData.displayTitle}`}
        className="w-full lg:w-44 h-40 lg:h-32 rounded-xl shrink-0 border border-border/70 bg-muted/25 relative overflow-hidden flex items-center justify-center p-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        {showArtworkImg ? (
          <img
            src={cardData.artworkUrl}
            alt={cardData.displayTitle}
            loading="lazy"
            onError={() => setImgError(true)}
            className="max-w-full max-h-full w-auto h-auto object-contain rounded-md transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            style={cardData.fallbackBgStyle}
            className="w-full h-full rounded-md flex flex-col items-center justify-center p-3 text-center text-white"
          >
            <Sparkles className="w-4 h-4 mb-1 opacity-80 shrink-0" />
            <p className="text-xs font-medium line-clamp-2 opacity-95">
              {cardData.displayTitle}
            </p>
          </div>
        )}
      </button>

      {/* CENTER: Title, Author, Badges & Inline Audio Player */}
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-2.5">
        <div className="space-y-1">
          <h3
            className={`text-sm sm:text-base font-semibold text-foreground leading-snug line-clamp-2 ${
              cardData.isFallbackTitle ? 'text-foreground/90' : ''
            }`}
          >
            {cardData.isFallbackTitle ? cardData.displayTitle : `“${cardData.displayTitle}”`}
          </h3>
          {cardData.authorName && (
            <p className="text-xs sm:text-sm text-foreground-secondary font-medium truncate">
              — {cardData.authorName}
            </p>
          )}
        </div>

        {/* Category & Status Badges */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {quote.category && (
            <span
              className={`text-xs px-2 py-0.5 rounded-sm font-medium capitalize border ${getCategoryBadgeClass(
                quote.category
              )}`}
            >
              {categoryLabel}
            </span>
          )}

          <span
            className={`text-xs px-2 py-0.5 rounded-sm font-medium border ${
              quote.isActive !== false
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
            }`}
          >
            {quote.isActive !== false ? 'Active' : 'Inactive'}
          </span>

          {quote.isHero && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-sm font-medium border bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30">
              <Sparkles className="w-3 h-3" />
              Hero
            </span>
          )}
        </div>

        {/* Inline Audio Player — only rendered when an actual audio track is attached */}
        {cardData.hasPlayableAudio && (
          <QuoteCardAudioPlayer
            quoteId={qId}
            audioUrl={cardData.audioUrl}
            audioTitle={cardData.audioTitle}
          />
        )}
      </div>

      {/* RIGHT: Compact Assignment Summary & Actions */}
      <div className="w-full lg:w-72 shrink-0 flex flex-col gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-border/70 lg:pl-5">
        <div className="bg-muted/30 border border-border/70 rounded-xl px-3 py-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary mb-2">
            <span>Assignments</span>
            <span className="text-primary font-bold normal-case text-xs">
              {summary.totalCount} total
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between rounded-md bg-background/60 border border-border/50 px-2.5 py-1.5">
              <span className="flex items-center gap-1.5 text-foreground-secondary">
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>Tags</span>
              </span>
              <span className="font-semibold text-foreground tabular-nums">{summary.tagCount}</span>
            </div>

            <div className="flex items-center justify-between rounded-md bg-background/60 border border-border/50 px-2.5 py-1.5">
              <span className="flex items-center gap-1.5 text-foreground-secondary">
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>Users</span>
              </span>
              <span className="font-semibold text-foreground tabular-nums">{summary.userCount}</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAssign(quote)}
            className="flex-1 h-9 px-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs shadow-2xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Assign</span>
          </button>

          <Link
            href={`/dashboard/admin/quotes/${quote._id}/edit-visual`}
            className="h-9 px-3 rounded-md border border-border bg-card hover:bg-muted text-foreground font-medium text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => onView(quote)}
            className="h-9 px-3 rounded-md border border-border bg-card hover:bg-muted text-foreground font-medium text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View</span>
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="More quote actions"
                className="h-9 w-9 shrink-0 rounded-md border border-border bg-card hover:bg-muted text-foreground-secondary hover:text-foreground transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-md p-1.5 shadow-lg">
              <DropdownMenuItem
                onClick={() => onOpenPreview(quote._id)}
                className="text-xs sm:text-sm cursor-pointer rounded-md flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-foreground-secondary" />
                <span>Open Preview</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => onToggleHero(quote)}
                className="text-xs sm:text-sm cursor-pointer rounded-md flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>{quote.isHero ? 'Unmark Hero Quote' : 'Mark as Hero Quote'}</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => onDuplicate(quote)}
                className="text-xs sm:text-sm cursor-pointer rounded-md flex items-center gap-2"
              >
                <Copy className="w-4 h-4 text-foreground-secondary" />
                <span>Duplicate</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => onToggleActive(quote._id)}
                className="text-xs sm:text-sm cursor-pointer rounded-md flex items-center gap-2"
              >
                {quote.isActive !== false ? (
                  <>
                    <ToggleLeft className="w-4 h-4 text-amber-500" />
                    <span>Deactivate</span>
                  </>
                ) : (
                  <>
                    <ToggleRight className="w-4 h-4 text-emerald-500" />
                    <span>Activate</span>
                  </>
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => onDelete(quote)}
                className="flex items-center gap-2 rounded-md text-xs sm:text-sm cursor-pointer !text-rose-600 hover:!bg-rose-500/10 hover:!text-rose-600"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </article>
  );
}
