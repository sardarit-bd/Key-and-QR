'use client';

import { useState, useRef, useEffect, forwardRef, useImperativeHandle, useCallback } from 'react';
import { Play, Pause } from 'lucide-react';
import { stopAllAudio, getActiveAudioId, STOP_ALL_AUDIO_EVENT } from '@/lib/audioCoordinator';
import {
  SILENT_AUDIO_URI,
  clampVolume,
  isSilentOrEmptySource,
  syncMediaSource,
  playMediaSafely,
  cleanupMediaElement,
} from './visualQuoteAudio.utils';

const VisualQuoteAudioPlayer = forwardRef(function VisualQuoteAudioPlayer({
  track,
  compact = false,
  className = '',
  disableAutoplay = false,
  paused = false,
}, ref) {
  // Initialize to false by default to prevent UI desync if browser blocks autoplay
  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRef = useRef(null);
  const playbackStateRef = useRef({
    prevSource: track?.source || null,
    autoplaySource: null,
  });
  const instanceIdRef = useRef(`audio_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`);
  const rafIdRef = useRef(null);

  const isVideoSource = Boolean(
    track?.source &&
    (track.source.endsWith('.mp4') ||
     track.source.endsWith('.webm') ||
     track.source.endsWith('.mov') ||
     track.type === 'video')
  );

  const isLooping = Boolean(track?.loop ?? true);

  // Cancel any active requestAnimationFrame volume ramp
  const cancelFade = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  // Smooth 200ms audio gain / volume ramp-up to eliminate pops and harsh starts
  const fadeAudioIn = useCallback((media, targetVolume = 1, durationMs = 200) => {
    if (!media) return;
    cancelFade();
    const safeTarget = clampVolume(targetVolume, 1);
    if (media.paused) {
      media.volume = safeTarget;
      return;
    }
    const safeDuration = Math.max(1, Number(durationMs) || 200);
    try {
      media.volume = 0;
      const startTime = performance.now();
      const step = (now) => {
        const elapsed = Math.max(0, now - startTime);
        const progress = Math.min(1, Math.max(0, elapsed / safeDuration));
        media.volume = clampVolume(progress * safeTarget, safeTarget);
        if (progress < 1 && !media.paused) {
          rafIdRef.current = requestAnimationFrame(step);
        } else {
          rafIdRef.current = null;
          if (!media.paused) {
            media.volume = safeTarget;
          }
        }
      };
      rafIdRef.current = requestAnimationFrame(step);
    } catch {
      media.volume = safeTarget;
    }
  }, [cancelFade]);

  // Global Audio Coordinator Listener: pause if another audio player started
  useEffect(() => {
    const handleStopAll = (e) => {
      if (e.detail?.exceptId !== instanceIdRef.current) {
        cancelFade();
        if (mediaRef.current && !mediaRef.current.paused) {
          try {
            mediaRef.current.pause();
          } catch {
            // Silently catch pause errors
          }
        }
        setIsPlaying(false);
      }
    };

    window.addEventListener(STOP_ALL_AUDIO_EVENT, handleStopAll);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, handleStopAll);
    };
  }, [cancelFade]);

  // Synchronous pause when controlled paused prop becomes true
  useEffect(() => {
    if (paused) {
      cancelFade();
      if (mediaRef.current && !mediaRef.current.paused) {
        try {
          mediaRef.current.pause();
        } catch {
          // Silently catch pause errors
        }
      }
      setIsPlaying(false);
    }
  }, [paused, cancelFade]);

  // Pre-warm the media element synchronously on direct user gesture before async operations
  const prime = useCallback(async () => {
    const media = mediaRef.current;
    if (!media) return false;
    try {
      const locationHref = typeof window !== 'undefined' ? window.location.href : '';
      const hasRealSource = !isSilentOrEmptySource(media.src, locationHref);
      if (!hasRealSource) {
        media.src = SILENT_AUDIO_URI;
      }
      media.muted = false;
      await media.play();
      return true;
    } catch (e) {
      if (e?.name === 'AbortError') return false;
      console.warn('[AudioPlayer] Prime attempt warning:', e?.message || e);
      return false;
    }
  }, []);

  // Attempt unmuted playback with smooth audio gain ramp-up and zero buffer flushing on same source
  const attemptPlay = useCallback(async (customTrack) => {
    const media = mediaRef.current;
    if (!media) return false;
    const source = customTrack?.source || (typeof customTrack === 'string' ? customTrack : track?.source);
    const targetVolume = customTrack?.volume ?? track?.volume ?? 1;
    const locationHref = typeof window !== 'undefined' ? window.location.href : '';

    const result = await playMediaSafely(media, playbackStateRef.current, {
      source,
      loop: isLooping,
      volume: targetVolume,
      locationHref,
      markAutoplayAttempted: true,
      isStillActive: () => getActiveAudioId() === instanceIdRef.current,
      onStopAll: () => stopAllAudio(instanceIdRef.current),
      onFadeIn: fadeAudioIn,
      onPlayStateChange: setIsPlaying,
    });

    if (!result.started && result.reason && result.reason !== 'AbortError' && result.reason !== 'empty_source') {
      console.warn('[AudioPlayer] Play attempt warning:', result.error?.message || result.reason);
    }
    return result.started;
  }, [track?.source, track?.volume, isLooping, fadeAudioIn]);

  const togglePlay = useCallback(() => {
    const media = mediaRef.current;
    if (!media || !track?.source) return;

    if (isPlaying) {
      cancelFade();
      media.pause();
      setIsPlaying(false);
    } else {
      const locationHref = typeof window !== 'undefined' ? window.location.href : '';
      playMediaSafely(media, playbackStateRef.current, {
        source: track.source,
        loop: isLooping,
        volume: track?.volume ?? 1,
        locationHref,
        markAutoplayAttempted: true,
        isStillActive: () => getActiveAudioId() === instanceIdRef.current,
        onStopAll: () => stopAllAudio(instanceIdRef.current),
        onFadeIn: fadeAudioIn,
        onPlayStateChange: setIsPlaying,
      }).then((result) => {
        if (!result.started && result.reason && result.reason !== 'AbortError') {
          console.warn('[AudioPlayer] User play trigger prevented:', result.error?.message || result.reason);
        }
      });
    }
  }, [isPlaying, track?.source, track?.volume, isLooping, cancelFade, fadeAudioIn]);

  const handleEnded = useCallback(() => {
    const media = mediaRef.current;
    if (isLooping && media && track?.source) {
      media.currentTime = 0;
      media
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          setIsPlaying(false);
        });
    } else {
      setIsPlaying(false);
    }
  }, [isLooping, track?.source]);

  useImperativeHandle(
    ref,
    () => ({
      play: async (customTrack) => {
        return attemptPlay(customTrack);
      },
      prime: async () => {
        return prime();
      },
      pause: () => {
        cancelFade();
        if (mediaRef.current) {
          try {
            mediaRef.current.pause();
          } catch {
            // Silently catch pause errors
          }
          setIsPlaying(false);
        }
      },
      togglePlay: () => {
        togglePlay();
      },
      get isPlaying() {
        return isPlaying;
      },
      get media() {
        return mediaRef.current;
      },
    }),
    [attemptPlay, prime, togglePlay, isPlaying, cancelFade]
  );

  // 1. Manage media source and volume; clean up ONLY when track source actually changes
  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !track?.source) return;

    const { changed } = syncMediaSource(media, playbackStateRef.current, track.source, {
      loop: isLooping,
      volume: track.volume ?? 1,
    });
    if (changed && media.paused) {
      setIsPlaying(false);
    }
  }, [track?.source, isLooping, track?.volume]);

  // Teardown when component unmounts: cancel volume animation frame and silence media
  useEffect(() => {
    return () => {
      cleanupMediaElement(mediaRef.current, { cancelFade, state: playbackStateRef.current });
    };
  }, [cancelFade]);

  // 2. Handle initial autoplay trigger once per distinct track source when conditions are met
  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !track?.source || paused || disableAutoplay) return;

    const shouldAutoplay = Boolean(track?.autoplay);
    const alreadyAttemptedForSource = playbackStateRef.current.autoplaySource === track.source;

    if (shouldAutoplay && !alreadyAttemptedForSource && !isPlaying) {
      const locationHref = typeof window !== 'undefined' ? window.location.href : '';
      playMediaSafely(media, playbackStateRef.current, {
        source: track.source,
        loop: isLooping,
        volume: track?.volume ?? 1,
        locationHref,
        markAutoplayAttempted: true,
        isStillActive: () => getActiveAudioId() === instanceIdRef.current,
        onStopAll: () => stopAllAudio(instanceIdRef.current),
        onFadeIn: fadeAudioIn,
        onPlayStateChange: setIsPlaying,
      }).then((result) => {
        if (!result.started && result.reason && result.reason !== 'AbortError') {
          console.warn('[AudioPlayer] Autoplay blocked by browser policy:', result.error?.message || result.reason);
        }
      });
    }
  }, [track?.source, track?.autoplay, track?.volume, isLooping, disableAutoplay, isPlaying, paused, fadeAudioIn]);

  const hasTrack = Boolean(track?.source);

  return (
    <div className={`inline-flex items-center z-30 ${className}`}>
      {isVideoSource ? (
        <video
          ref={mediaRef}
          data-audio-id={instanceIdRef.current}
          src={track?.source || undefined}
          loop={isLooping}
          playsInline={true}
          preload="auto"
          onPlay={() => {
            if (mediaRef.current?.src !== SILENT_AUDIO_URI) {
              setIsPlaying(true);
            }
          }}
          onPause={() => {
            if (mediaRef.current?.src !== SILENT_AUDIO_URI) {
              setIsPlaying(false);
            }
          }}
          onEnded={handleEnded}
          onError={(err) => {
            if (track?.source) console.warn('[AudioPlayer] Video load error:', err);
          }}
          className="hidden"
        />
      ) : (
        <audio
          ref={mediaRef}
          data-audio-id={instanceIdRef.current}
          src={track?.source || undefined}
          loop={isLooping}
          playsInline={true}
          preload="auto"
          onPlay={() => {
            if (mediaRef.current?.src !== SILENT_AUDIO_URI) {
              setIsPlaying(true);
            }
          }}
          onPause={() => {
            if (mediaRef.current?.src !== SILENT_AUDIO_URI) {
              setIsPlaying(false);
            }
          }}
          onEnded={handleEnded}
          onError={(err) => {
            if (track?.source) console.warn('[AudioPlayer] Audio load error:', err);
          }}
        />
      )}

      {/* Main Play/Pause Button — visible once an audio track is available */}
      {hasTrack ? (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause media' : 'Play media'}
          className={`group cursor-pointer flex items-center justify-center gap-2 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/20 text-white shadow-xl transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-accent/50 ${
            compact
              ? 'w-10 h-10 min-w-[40px] min-h-[40px]'
              : 'min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium'
          }`}
        >
          <div className="relative flex items-center justify-center">
            {isPlaying ? (
              <Pause size={16} className="fill-current text-accent transition-transform group-hover:scale-110" />
            ) : (
              <Play size={16} className="fill-current text-white translate-x-0.5 transition-transform group-hover:scale-110" />
            )}
          </div>
          {!compact && (
            <span className="text-white/90 group-hover:text-white font-medium select-none tracking-wide text-xs">
              {isPlaying ? 'Pause' : 'Play'}
            </span>
          )}
        </button>
      ) : (
        <div className="w-8" />
      )}
    </div>
  );
});

export default VisualQuoteAudioPlayer;
