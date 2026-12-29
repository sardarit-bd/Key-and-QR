'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause } from 'lucide-react';
import { stopAllAudio, getActiveAudioId, STOP_ALL_AUDIO_EVENT } from '@/lib/audioCoordinator';

export function formatDuration(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return '--:--';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function MusicAudioPreview({ url, durationSec = null, className = '' }) {
  const audioRef = useRef(null);
  const instanceIdRef = useRef(`music_preview_${Math.random().toString(36).slice(2, 9)}`);
  const playRequestIdRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    typeof durationSec === 'number' && Number.isFinite(durationSec) ? durationSec : 0
  );
  const [hasLoadedSrc, setHasLoadedSrc] = useState(false);

  // Reset audio element cleanly when preview URL changes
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
  }, [url]);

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
    if (!audio || !url) return;

    if (isPlaying) {
      playRequestIdRef.current += 1;
      audio.pause();
      setIsPlaying(false);
      return;
    }

    const reqId = ++playRequestIdRef.current;
    stopAllAudio(instanceIdRef.current);

    if (!hasLoadedSrc || audio.error || audio.readyState === 0) {
      audio.src = url;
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
        console.warn('[MusicAudioPreview] Playback failed:', err?.message || err);
      }
      setIsPlaying(false);
    }
  }, [isPlaying, url, hasLoadedSrc]);

  const handleSeek = (e) => {
    const audio = audioRef.current;
    const next = Number(e.target.value);
    if (!audio || !Number.isFinite(next)) return;
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const maxDuration = duration > 0 ? duration : durationSec || 0;

  return (
    <div className={`flex items-center gap-3 min-w-[200px] ${className}`}>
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

      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause audio preview' : 'Play audio preview'}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all border ${
          isPlaying
            ? 'bg-primary text-primary-foreground border-primary shadow-xs'
            : 'bg-primary/12 hover:bg-primary/20 text-primary border-primary/25'
        }`}
      >
        {isPlaying ? (
          <Pause size={14} fill="currentColor" />
        ) : (
          <Play size={14} fill="currentColor" className="ml-0.5" />
        )}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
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
        <div className="flex justify-between text-[11px] font-mono text-foreground-tertiary leading-none">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(maxDuration || null)}</span>
        </div>
      </div>
    </div>
  );
}
