'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  Plus,
  Download,
  Pencil,
  Archive,
  RotateCcw,
  Trash2,
  Info,
} from 'lucide-react';
import { stopAllAudio, getActiveAudioId, STOP_ALL_AUDIO_EVENT } from '@/lib/audioCoordinator';
import { formatDuration } from '@/components/dashboard/admin/music/MusicAudioPreview';
import MusicArtworkTile from './MusicArtworkTile';

/**
 * Build a direct-download URL for Cloudinary-hosted audio files using `fl_attachment`.
 * Falls back to the original URL for non-Cloudinary sources.
 */
export function getCloudinaryDownloadUrl(url) {
  if (!url || typeof url !== 'string') return '#';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/fl_attachment')) {
    return url.replace('/upload/', '/upload/fl_attachment/');
  }
  return url;
}

function formatDurationWithUnit(seconds) {
  const formatted = formatDuration(seconds);
  if (formatted === '--:--') return '--:--';
  return `${formatted} Mins`;
}

export default function MusicTrackRow({
  track,
  formatBytes,
  formatDate,
  onStartEdit,
  onRequestDelete,
  onToggleArchive,
  isArchiving = false,
  onOpenUsage,
  onAssign = null,
}) {
  const audioRef = useRef(null);
  const instanceIdRef = useRef(`music_row_${track._id || Math.random().toString(36).slice(2, 9)}`);
  const playRequestIdRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    typeof track.durationSec === 'number' && Number.isFinite(track.durationSec) ? track.durationSec : 0
  );
  const [hasLoadedSrc, setHasLoadedSrc] = useState(false);

  const isUsed = (track.usageCount || 0) > 0;
  const maxDuration = duration > 0 ? duration : track.durationSec || 0;
  const downloadUrl = getCloudinaryDownloadUrl(track.url);

  // Reset audio element cleanly when track URL changes
  useEffect(() => {
    playRequestIdRef.current += 1;
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      try {
        audio.pause();
      } catch {
        // ignore
      }
    }
    setHasLoadedSrc(false);
    setIsPlaying(false);
    setCurrentTime(0);
  }, [track.url]);

  // Pause automatically when any other audio stream starts via global audioCoordinator
  useEffect(() => {
    const handleStopAll = (e) => {
      if (e.detail?.exceptId !== instanceIdRef.current) {
        playRequestIdRef.current += 1;
        if (audioRef.current && !audioRef.current.paused) {
          try {
            audioRef.current.pause();
          } catch {
            // ignore
          }
        }
        setIsPlaying(false);
      }
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, handleStopAll);
    return () => {
      playRequestIdRef.current += 1;
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, handleStopAll);
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !track.url) return;

    if (isPlaying) {
      playRequestIdRef.current += 1;
      audio.pause();
      setIsPlaying(false);
      return;
    }

    const reqId = ++playRequestIdRef.current;
    stopAllAudio(instanceIdRef.current);

    if (!hasLoadedSrc || audio.error || audio.readyState === 0) {
      audio.src = track.url;
      audio.load();
      setHasLoadedSrc(true);
    }

    try {
      await audio.play();
      if (playRequestIdRef.current !== reqId || getActiveAudioId() !== instanceIdRef.current) {
        audio.pause();
        setIsPlaying(false);
        return;
      }
      setIsPlaying(true);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setHasLoadedSrc(false);
        console.warn('[MusicTrackRow] Playback failed:', err?.message || err);
      }
      setIsPlaying(false);
    }
  }, [isPlaying, track.url, hasLoadedSrc]);

  const handleSeek = (e) => {
    const audio = audioRef.current;
    const next = Number(e.target.value);
    if (!audio || !Number.isFinite(next)) return;
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const subtitleParts = [
    track.category || 'Uncategorized',
    formatBytes ? formatBytes(track.fileSize) : null,
    formatDate ? formatDate(track.createdAt) : null,
  ].filter(Boolean);

  return (
    <div
      className={`group relative rounded-lg border transition-all duration-150 px-3.5 sm:px-5 py-3 ${
        isPlaying
          ? 'bg-muted/60 border-foreground/30 ring-1 ring-ring/40 shadow-xs'
          : 'bg-card border-border/60 hover:border-border hover:bg-muted/25'
      }`}
    >
      <audio
        ref={audioRef}
        data-audio-id={instanceIdRef.current}
        preload="none"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setHasLoadedSrc(false);
        }}
      />

      <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4">
        {/* Left: Play/Pause + optional Plus + Artwork + Title/Subtitle */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              isPlaying
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground-secondary hover:text-foreground hover:bg-muted'
            }`}
          >
            {isPlaying ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" className="ml-0.5" />
            )}
          </button>

          {typeof onAssign === 'function' && (
            <button
              type="button"
              onClick={() => onAssign(track)}
              aria-label={`Assign ${track.title}`}
              title="Assign track"
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-foreground-tertiary hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
            >
              <Plus size={16} />
            </button>
          )}

          <MusicArtworkTile
            artworkUrl={track.artworkUrl || track.thumbnailUrl || null}
            title={track.title}
            category={track.category}
            isPlaying={isPlaying}
            size="md"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <p className="font-semibold text-sm text-foreground truncate" title={track.title}>
                {track.title}
              </p>
              <span
                className={`shrink-0 inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold capitalize ${
                  track.status === 'active'
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'bg-warning-subtle text-warning border border-warning-border'
                }`}
              >
                {track.status}
              </span>
            </div>
            <p className="text-xs text-foreground-tertiary truncate mt-0.5">
              {subtitleParts.join(' · ')}
            </p>
          </div>
        </div>

        {/* Center-Right: Progress Scrubber (always accessible when loaded/playing) + Duration */}
        <div className="flex items-center justify-between lg:justify-end gap-4 pl-12 lg:pl-0 shrink-0">
          {(isPlaying || currentTime > 0) && (
            <div className="flex items-center gap-2 w-full sm:w-44">
              <span className="text-[11px] font-mono text-foreground-tertiary tabular-nums shrink-0">
                {formatDuration(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={maxDuration || 100}
                step={0.1}
                value={maxDuration ? Math.min(currentTime, maxDuration) : 0}
                disabled={!hasLoadedSrc || !maxDuration}
                onChange={handleSeek}
                aria-label="Audio playback progress"
                className="w-full h-1.5 bg-muted rounded-full accent-primary cursor-pointer disabled:opacity-40"
              />
            </div>
          )}

          <span className="text-xs font-medium text-foreground-secondary tabular-nums whitespace-nowrap">
            {formatDurationWithUnit(maxDuration || null)}
          </span>
        </div>

        {/* Right: Download Button (Reference 2 amber style) + Preserved Admin Actions */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-border/40 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenUsage?.(track._id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/70 hover:bg-muted text-foreground-secondary hover:text-foreground text-[11px] font-medium cursor-pointer transition-colors"
              title="View quotes using this track"
            >
              <Info size={12} />
              <span>
                {track.usageCount || 0} {track.usageCount === 1 ? 'quote' : 'quotes'}
              </span>
            </button>

            <a
              href={downloadUrl}
              download={track.originalName || `${track.title}.mp3`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Download ${track.title}`}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-secondary hover:bg-muted text-foreground border border-border text-xs font-medium transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Download</span>
            </a>
          </div>

          <div className="inline-flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onStartEdit?.(track)}
              className="p-2 rounded-md text-foreground-tertiary hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
              title="Edit track"
              aria-label={`Edit ${track.title}`}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => onToggleArchive?.(track)}
              disabled={isArchiving}
              className="p-2 rounded-md text-foreground-tertiary hover:text-warning hover:bg-warning-subtle cursor-pointer transition-colors"
              title={track.status === 'archived' ? 'Restore to active' : 'Archive track'}
              aria-label={track.status === 'archived' ? `Restore ${track.title}` : `Archive ${track.title}`}
            >
              {track.status === 'archived' ? <RotateCcw size={14} /> : <Archive size={14} />}
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete?.(track)}
              disabled={isUsed}
              className="p-2 rounded-md text-foreground-tertiary hover:text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              title={
                isUsed
                  ? 'In use by quotes — archive instead'
                  : 'Delete unused track'
              }
              aria-label={`Delete ${track.title}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
