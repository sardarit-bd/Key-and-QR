import test from "node:test";
import assert from "node:assert/strict";
import {
  SILENT_AUDIO_URI,
  isSameMediaSource,
  syncMediaSource,
  playMediaSafely,
  cleanupMediaElement,
} from "./visualQuoteAudio.utils.js";

function createMockMedia({ playBehavior } = {}) {
  let _src = "";
  let srcAssignments = 0;
  let playCalls = 0;
  let pauseCalls = 0;

  const media = {
    paused: true,
    muted: false,
    loop: false,
    volume: 1,
    get src() {
      return _src;
    },
    set src(val) {
      srcAssignments += 1;
      _src = val;
    },
    get srcAssignments() {
      return srcAssignments;
    },
    get playCalls() {
      return playCalls;
    },
    get pauseCalls() {
      return pauseCalls;
    },
    async play() {
      playCalls += 1;
      if (playBehavior) {
        await playBehavior(media, playCalls);
      }
      media.paused = false;
    },
    pause() {
      pauseCalls += 1;
      media.paused = true;
    },
  };

  return media;
}

test("audio source is not reassigned unnecessarily when imperative play and effect sync use the same source", async () => {
  const media = createMockMedia();
  const state = { prevSource: null, autoplaySource: null };
  const trackUrl = "https://cdn.example.com/audio/quote-1.mp3";

  // 1. Imperative play (e.g. from handleReveal)
  const playRes = await playMediaSafely(media, state, {
    source: trackUrl,
    loop: true,
    volume: 0.8,
    markAutoplayAttempted: true,
  });
  assert.equal(playRes.started, true);
  assert.equal(media.srcAssignments, 1);
  assert.equal(state.prevSource, trackUrl);
  assert.equal(state.autoplaySource, trackUrl);

  // 2. Subsequent React effect sync for the same track must NOT reassign media.src
  const syncRes = syncMediaSource(media, state, trackUrl, { loop: true, volume: 0.8 });
  assert.equal(syncRes.changed, false);
  assert.equal(media.srcAssignments, 1);
});

test("same source does not trigger duplicate playback when autoplay effect checks autoplaySource", async () => {
  const media = createMockMedia();
  const state = { prevSource: null, autoplaySource: null };
  const trackUrl = "https://cdn.example.com/audio/quote-1.mp3";

  await playMediaSafely(media, state, {
    source: trackUrl,
    markAutoplayAttempted: true,
  });
  assert.equal(media.playCalls, 1);

  // Effect guard: alreadyAttemptedForSource is true for same trackUrl
  const alreadyAttemptedForSource = state.autoplaySource === trackUrl;
  assert.equal(alreadyAttemptedForSource, true);
});

test("a genuinely different source updates media.src and resets autoplaySource", async () => {
  const media = createMockMedia();
  const state = { prevSource: null, autoplaySource: null };
  const track1 = "https://cdn.example.com/audio/quote-1.mp3";
  const track2 = "https://cdn.example.com/audio/quote-2.mp3";

  await playMediaSafely(media, state, {
    source: track1,
    markAutoplayAttempted: true,
  });
  assert.equal(media.paused, false);
  assert.equal(state.autoplaySource, track1);

  const syncRes = syncMediaSource(media, state, track2, { loop: true, volume: 1 });
  assert.equal(syncRes.changed, true);
  assert.equal(media.src, track2);
  assert.equal(media.srcAssignments, 2);
  assert.equal(media.pauseCalls, 1); // Old audio paused before switching
  assert.equal(state.prevSource, track2);
  assert.equal(state.autoplaySource, null); // New track eligible for playback
});

test("AbortError is handled safely without unhandled rejection or false playing state", async () => {
  const media = createMockMedia({
    async playBehavior() {
      const err = new Error("The play() request was interrupted");
      err.name = "AbortError";
      throw err;
    },
  });
  const state = { prevSource: null, autoplaySource: null };
  const states = [];

  const res = await playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/quote-1.mp3",
    onPlayStateChange: (v) => states.push(v),
  });

  assert.equal(res.started, false);
  assert.equal(res.reason, "AbortError");
  assert.deepEqual(states, []);
});

test("NotAllowedError leaves player paused (isPlaying: false) and allows manual Play afterwards", async () => {
  let blockAutoplay = true;
  const media = createMockMedia({
    async playBehavior() {
      if (blockAutoplay) {
        const err = new Error("play() failed because the user didn't interact with the document first.");
        err.name = "NotAllowedError";
        throw err;
      }
    },
  });
  const state = { prevSource: null, autoplaySource: null };
  let isPlaying = false;
  const trackUrl = "https://cdn.example.com/audio/quote-1.mp3";

  // 1. Autoplay blocked by browser
  const autoRes = await playMediaSafely(media, state, {
    source: trackUrl,
    markAutoplayAttempted: true,
    onPlayStateChange: (v) => {
      isPlaying = v;
    },
  });
  assert.equal(autoRes.started, false);
  assert.equal(autoRes.reason, "NotAllowedError");
  assert.equal(isPlaying, false);
  assert.equal(media.paused, true);

  // 2. Manual Play triggered by user tap succeeds
  blockAutoplay = false;
  const manualRes = await playMediaSafely(media, state, {
    source: trackUrl,
    onPlayStateChange: (v) => {
      isPlaying = v;
    },
  });
  assert.equal(manualRes.started, true);
  assert.equal(isPlaying, true);
  assert.equal(media.paused, false);

  // 3. Manual Pause works cleanly
  media.pause();
  isPlaying = false;
  assert.equal(media.paused, true);
  assert.equal(isPlaying, false);
});

test("multiple quote tracks (Quote 1 -> Quote 2 -> Quote 3) switch without stale playback", async () => {
  const media = createMockMedia();
  const state = { prevSource: null, autoplaySource: null };
  let isPlaying = false;
  let stopAllCount = 0;

  const tracks = [
    "https://cdn.example.com/audio/quote-1.mp3",
    "https://cdn.example.com/audio/quote-2.mp3",
    "https://cdn.example.com/audio/quote-3.mp3",
  ];

  for (let i = 0; i < tracks.length; i += 1) {
    const res = await playMediaSafely(media, state, {
      source: tracks[i],
      markAutoplayAttempted: true,
      onStopAll: () => {
        stopAllCount += 1;
      },
      onPlayStateChange: (v) => {
        isPlaying = v;
      },
    });
    assert.equal(res.started, true);
    assert.equal(isPlaying, true);
    assert.equal(media.src, tracks[i]);
    assert.equal(state.prevSource, tracks[i]);
    assert.equal(state.autoplaySource, tracks[i]);
  }

  assert.equal(media.srcAssignments, 3);
  assert.equal(media.pauseCalls, 2); // Quote 1 paused before Quote 2; Quote 2 paused before Quote 3
  assert.equal(stopAllCount, 3);
});

test("component cleanup pauses media, clears src, and cancels fade", async () => {
  const media = createMockMedia();
  const state = { prevSource: null, autoplaySource: null };
  let fadeCancelled = false;

  await playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/quote-1.mp3",
  });
  assert.equal(media.paused, false);

  cleanupMediaElement(media, {
    cancelFade: () => {
      fadeCancelled = true;
    },
  });

  assert.equal(fadeCancelled, true);
  assert.equal(media.paused, true);
  assert.equal(media.src, "");
});

test("silent priming URI is never treated as a real playable track", async () => {
  const media = createMockMedia();
  media.src = SILENT_AUDIO_URI;
  const state = { prevSource: null, autoplaySource: null };
  let isPlaying = true;

  const res = await playMediaSafely(media, state, {
    onPlayStateChange: (v) => {
      isPlaying = v;
    },
  });

  assert.equal(res.started, false);
  assert.equal(res.reason, "empty_source");
  assert.equal(isPlaying, false);
  assert.equal(isSameMediaSource("https://app.example.com/audio/a.mp3", "/audio/a.mp3"), true);
});


// ============================================================================
// Task 3 Regression Tests: Fade timing, race conditions, retry & cleanup
// ============================================================================

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test("fade-in starts ONLY after media.play() resolves and delayed buffering never leaves volume at 0", async () => {
  const deferred = createDeferred();
  const events = [];
  const media = createMockMedia({
    async playBehavior() {
      events.push("play_started");
      await deferred.promise;
      events.push("play_resolved");
    },
  });
  const state = { prevSource: null, autoplaySource: null };

  const playPromise = playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/buffered.mp3",
    volume: 0.75,
    onFadeIn: (m, targetVol) => {
      events.push("fade_in");
      assert.equal(m.paused, false, "media must already be playing when fade-in starts");
      m.volume = targetVol;
    },
  });

  // While play() is still pending (buffering), fade-in must NOT have started
  await Promise.resolve();
  assert.deepEqual(events, ["play_started"]);
  assert.equal(media.volume, 0.75);

  deferred.resolve();
  const res = await playPromise;
  assert.equal(res.started, true);
  assert.deepEqual(events, ["play_started", "play_resolved", "fade_in"]);
  assert.equal(media.volume, 0.75);
});

test("switching tracks while a previous play() promise is pending supersedes the stale request", async () => {
  const firstDeferred = createDeferred();
  let callIndex = 0;
  const media = createMockMedia({
    async playBehavior() {
      callIndex += 1;
      if (callIndex === 1) {
        await firstDeferred.promise;
      }
    },
  });
  const state = { prevSource: null, autoplaySource: null };

  // Start track 1 (slow to buffer)
  const p1 = playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/track-1.mp3",
  });

  // Immediately switch to track 2 before track 1 resolves
  const p2 = playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/track-2.mp3",
  });

  const res2 = await p2;
  assert.equal(res2.started, true);
  assert.equal(media.src, "https://cdn.example.com/audio/track-2.mp3");

  // Now track 1's stale play() resolves — it must be treated as superseded
  firstDeferred.resolve();
  const res1 = await p1;
  assert.equal(res1.started, false);
  assert.equal(res1.reason, "superseded");
});

test("inactive player (isStillActive returns false after play resolves) pauses immediately", async () => {
  const deferred = createDeferred();
  let activePlayer = "player-A";
  const media = createMockMedia({
    async playBehavior() {
      await deferred.promise;
    },
  });
  const state = { prevSource: null, autoplaySource: null };

  const playPromise = playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/track-a.mp3",
    isStillActive: () => activePlayer === "player-A",
  });

  // Another player takes over while player-A is buffering
  activePlayer = "player-B";
  deferred.resolve();

  const res = await playPromise;
  assert.equal(res.started, false);
  assert.equal(res.reason, "superseded");
  assert.equal(media.paused, true);
});

test("retry after a prior media.error reloads the source and plays cleanly", async () => {
  let loadCalls = 0;
  const media = createMockMedia();
  media.error = { code: 2, message: "MEDIA_ERR_NETWORK" };
  media.load = () => {
    loadCalls += 1;
    media.error = null;
  };
  const state = { prevSource: null, autoplaySource: null };

  const res = await playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/retry-track.mp3",
    volume: 0.9,
  });

  assert.equal(loadCalls, 1);
  assert.equal(res.started, true);
  assert.equal(media.paused, false);
});

test("cleanupMediaElement invalidates any in-flight play() request on unmount", async () => {
  const deferred = createDeferred();
  const media = createMockMedia({
    async playBehavior() {
      await deferred.promise;
    },
  });
  const state = { prevSource: null, autoplaySource: null };

  const playPromise = playMediaSafely(media, state, {
    source: "https://cdn.example.com/audio/unmount-track.mp3",
  });

  // Component unmounts before play() resolves
  cleanupMediaElement(media, { state });
  deferred.resolve();

  const res = await playPromise;
  assert.equal(res.started, false);
  assert.equal(res.reason, "superseded");
  assert.equal(media.paused, true);
});
