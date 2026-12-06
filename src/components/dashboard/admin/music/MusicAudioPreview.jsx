'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause } from 'lucide-react';
import { stopAllAudio, STOP_ALL_AUDIO_EVENT } from '@/lib/audioCoordinator';

export function formatDuration(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return '--:--';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function MusicAudioPreview({ url, durationSec = null }) {
  const audioRef = useRef(null);
  const instanceIdRef = useRef(`music_preview_${Math.random().toString(36).slice(2, 9)}`);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    typeof durationSec === 'number' && Number.isFinite(durationSec) ? durationSec : 0
  );
  const [hasLoadedSrc, setHasLoadedSrc] = useState(false);

  // Pause automatically when any other audio stream starts via global audioCoordinator
  useEffect(() => {
    const handleStopAll = (e) => {
      if (e.detail?.exceptId !== instanceIdRef.current) {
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
      audio.pause();
      setIsPlaying(false);
      return;
    }

    stopAllAudio(instanceIdRef.current);

    if (!hasLoadedSrc) {
      audio.src = url;
      setHasLoadedSrc(true);
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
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
    <div className="flex items-center gap-2.5 min-w-[180px] max-w-[240px]">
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
        onPause={() => setIsPlaying(false)}
      />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause audio preview' : 'Play audio preview'}
        className="w-8 h-8 rounded-full bg-primary/15 hover:bg-primary/25 text-primary border border-primary/25 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
      >
        {isPlaying ? (
          <Pause size={13} fill="currentColor" />
        ) : (
          <Play size={13} fill="currentColor" className="ml-0.5" />
        )}
      </button>

      <div className="flex-1 min-w-0 space-y-0.5">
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
        <div className="flex justify-between text-[10px] font-mono text-foreground-tertiary">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(maxDuration || null)}</span>
        </div>
      </div>
    </div>
  );
}
