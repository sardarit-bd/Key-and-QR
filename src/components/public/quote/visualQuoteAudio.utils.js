// Pure audio source synchronization and playback helpers for VisualQuoteAudioPlayer.

export const SILENT_AUDIO_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function clampVolume(value, fallback = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(1, Math.max(0, num));
}

export function isSilentOrEmptySource(src, locationHref = '') {
  if (!src) return true;
  if (src === SILENT_AUDIO_URI) return true;
  if (locationHref && src === locationHref) return true;
  return false;
}

export function isSameMediaSource(currentSrc, targetSrc) {
  if (!currentSrc || !targetSrc) return false;
  if (currentSrc === targetSrc) return true;
  // Handle relative targetSrc resolved to absolute URL by HTMLMediaElement.src
  if (!targetSrc.startsWith('http://') && !targetSrc.startsWith('https://') && !targetSrc.startsWith('data:')) {
    return currentSrc.endsWith(targetSrc);
  }
  return false;
}

/**
 * Synchronizes `media.src` with `nextSource` without reassigning when the
 * element already holds the same source (preventing AbortError on in-flight play()).
 *
 * Mutates `state.prevSource` and resets `state.autoplaySource` when a genuinely
 * different source is applied.
 */
export function syncMediaSource(media, state, nextSource, { loop = true, volume = 1 } = {}) {
  if (!media || !nextSource) {
    return { changed: false };
  }

  const alreadyTracked = state.prevSource === nextSource;
  const alreadyLoaded = isSameMediaSource(media.src || '', nextSource);

  if (!alreadyTracked || !alreadyLoaded) {
    // Pause any previously playing track before switching to a genuinely new source
    if (state.prevSource && state.prevSource !== nextSource && !media.paused) {
      try {
        media.pause();
      } catch {
        // Ignore pause errors during source switch
      }
    }

    if (!alreadyLoaded) {
      media.src = nextSource;
    }
    state.prevSource = nextSource;
    state.playRequestToken = (state.playRequestToken || 0) + 1;
    if (!alreadyTracked) {
      state.autoplaySource = null;
    }
    media.loop = Boolean(loop);
    media.volume = clampVolume(volume, 1);
    return { changed: true };
  }

  media.loop = Boolean(loop);
  media.volume = clampVolume(volume, 1);
  return { changed: false };
}

/**
 * Safely plays a media track while keeping `state.prevSource`, `state.autoplaySource`,
 * and UI `isPlaying` state synchronized. Never throws unhandled rejections.
 *
 * - Uses a monotonic request token + optional `isStillActive()` check so superseded
 *   or stale in-flight `play()` promises cannot start after a track switch or another
 *   player becoming active.
 * - Triggers `onFadeIn` ONLY after `media.play()` resolves so delayed buffering never
 *   leaves a playing track stuck at volume 0.
 * - Recovers from prior media errors by reloading the source on retry.
 */
export async function playMediaSafely(
  media,
  state,
  {
    source,
    loop = true,
    volume = 1,
    locationHref = '',
    markAutoplayAttempted = false,
    isStillActive,
    onStopAll,
    onFadeIn,
    onPlayStateChange,
  } = {}
) {
  if (!media) return { started: false, reason: 'no_media' };

  if (source) {
    syncMediaSource(media, state, source, { loop, volume });
  }

  const activeSrc = media.src || '';
  if (isSilentOrEmptySource(activeSrc, locationHref)) {
    onPlayStateChange?.(false);
    return { started: false, reason: 'empty_source' };
  }

  // Recover cleanly from prior media loading error on retry
  if (media.error) {
    try {
      media.src = source || activeSrc;
      media.load?.();
    } catch {
      // Ignore reload errors; play() will surface any persistent failure
    }
  }

  if (markAutoplayAttempted && (source || state.prevSource)) {
    state.autoplaySource = source || state.prevSource;
  }

  const requestToken = (state.playRequestToken || 0) + 1;
  state.playRequestToken = requestToken;

  const targetVolume = clampVolume(volume, 1);

  try {
    onStopAll?.();
    media.muted = false;
    await media.play();

    // Verify this playback request was not superseded while play() was buffering
    const tokenSuperseded = state.playRequestToken !== requestToken;
    const playerInactive = typeof isStillActive === 'function' && !isStillActive();
    if (tokenSuperseded || playerInactive) {
      try {
        media.pause();
      } catch {
        // Ignore pause errors on superseded stream
      }
      onPlayStateChange?.(false);
      return { started: false, reason: 'superseded' };
    }

    const playing = !media.paused;
    if (playing) {
      if (typeof onFadeIn === 'function') {
        onFadeIn(media, targetVolume, 200);
      } else {
        media.volume = targetVolume;
      }
    }
    onPlayStateChange?.(playing);
    return { started: playing, reason: playing ? null : 'paused' };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { started: false, reason: 'AbortError' };
    }
    onPlayStateChange?.(false);
    return { started: false, reason: err?.name || 'Error', error: err };
  }
}

export function cleanupMediaElement(media, { cancelFade, state } = {}) {
  cancelFade?.();
  if (state) {
    state.playRequestToken = (state.playRequestToken || 0) + 1;
  }
  if (!media) return;
  try {
    media.pause();
    media.removeAttribute?.('src');
    media.src = '';
  } catch {
    // Ignore teardown errors
  }
}
