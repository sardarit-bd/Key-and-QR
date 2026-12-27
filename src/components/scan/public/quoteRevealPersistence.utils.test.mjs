import test from "node:test";
import assert from "node:assert/strict";
import {
  shouldRestoreRevealedQuote,
  resolveQuoteRenderMode,
} from "./quoteRevealPersistence.utils.js";

test("returns false for null, undefined, or empty data", () => {
  assert.equal(shouldRestoreRevealedQuote(null), false);
  assert.equal(shouldRestoreRevealedQuote(undefined), false);
  assert.equal(shouldRestoreRevealedQuote({}), false);
});

test("returns false on initial scan before any quote is revealed", () => {
  const data = {
    latestQuote: null,
    canReveal: true,
    usedToday: 0,
    giftCeremonyPending: false,
  };
  assert.equal(shouldRestoreRevealedQuote(data), false);
});

test("returns true on page refresh for free user who already revealed today (canReveal: false)", () => {
  const data = {
    latestQuote: { _id: "q1", text: "Keep going." },
    canReveal: false,
    usedToday: 1,
    dailyLimitReached: true,
    giftCeremonyPending: false,
  };
  assert.equal(shouldRestoreRevealedQuote(data), true);
});

test("returns true on page refresh for subscriber who revealed 1 of 3 quotes (usedToday > 0, canReveal: true)", () => {
  const data = {
    latestQuote: { _id: "q2", text: "Stay inspired." },
    canReveal: true,
    usedToday: 1,
    dailyLimitReached: false,
    isSubscriber: true,
    giftCeremonyPending: false,
  };
  assert.equal(shouldRestoreRevealedQuote(data), true);
});

test("returns false when 24h cooldown has expired (usedToday: 0, canReveal: true) even if historical latestQuote exists", () => {
  const data = {
    latestQuote: { _id: "q-old", text: "Yesterday's quote." },
    canReveal: true,
    usedToday: 0,
    dailyLimitReached: false,
    giftCeremonyPending: false,
  };
  assert.equal(shouldRestoreRevealedQuote(data), false);
});

test("returns false when giftCeremonyPending is true so gift ceremony displays first", () => {
  const data = {
    latestQuote: { _id: "q3", text: "Gift quote." },
    canReveal: false,
    usedToday: 1,
    giftCeremonyPending: true,
  };
  assert.equal(shouldRestoreRevealedQuote(data), false);
});

test("returns true for personal message tags when gift ceremony is not pending", () => {
  assert.equal(
    shouldRestoreRevealedQuote({ isPersonalMessage: true, giftCeremonyPending: false }),
    true
  );
  assert.equal(
    shouldRestoreRevealedQuote({
      latestQuote: { isPersonalMessage: true },
      giftCeremonyPending: false,
    }),
    true
  );
});

test("restores a visual quote (renderedImages or editorData with empty text) in visual mode after refresh", () => {
  const visualWithRenderedImage = {
    latestQuote: {
      _id: "q-vis-1",
      text: "",
      category: "faith",
      renderedImages: { mobile: { url: "https://cdn.example.com/m.webp" } },
    },
    canReveal: false,
    usedToday: 1,
    giftCeremonyPending: false,
  };
  assert.equal(shouldRestoreRevealedQuote(visualWithRenderedImage), true);
  assert.equal(
    resolveQuoteRenderMode(visualWithRenderedImage.latestQuote, visualWithRenderedImage),
    "visual"
  );

  const visualWithCanvas = {
    latestQuote: {
      _id: "q-vis-2",
      text: "",
      category: "love",
      editorData: { mobile: { elements: [{ type: "textbox", text: "Hello" }] } },
    },
    canReveal: false,
    usedToday: 1,
    giftCeremonyPending: false,
  };
  assert.equal(shouldRestoreRevealedQuote(visualWithCanvas), true);
  assert.equal(
    resolveQuoteRenderMode(visualWithCanvas.latestQuote, visualWithCanvas),
    "visual"
  );
});

test("restores a text-only quote in text mode after refresh", () => {
  const textOnly = {
    latestQuote: {
      _id: "q-txt-1",
      text: "Keep moving forward.",
      author: "InspireTag",
      editorData: null,
      renderedImages: null,
    },
    canReveal: false,
    usedToday: 1,
    giftCeremonyPending: false,
  };
  assert.equal(shouldRestoreRevealedQuote(textOnly), true);
  assert.equal(resolveQuoteRenderMode(textOnly.latestQuote, textOnly), "text");
});

test("returns unavailable instead of text mode when quote has neither visual data nor text (prevents heart-only screen)", () => {
  const strippedQuote = {
    latestQuote: {
      _id: "q-empty",
      text: "",
      category: "faith",
      author: null,
      editorData: null,
      renderedImages: null,
    },
    canReveal: false,
    usedToday: 1,
    giftCeremonyPending: false,
  };
  assert.equal(
    resolveQuoteRenderMode(strippedQuote.latestQuote, strippedQuote),
    "unavailable"
  );
  assert.equal(resolveQuoteRenderMode({ text: "   " }, {}), "unavailable");
  assert.equal(resolveQuoteRenderMode(null, null), "unavailable");
});

test("expired 24h cooldown (canReveal: true, usedToday: 0) does not force-restore even if isPersonalMessage is true", () => {
  assert.equal(
    shouldRestoreRevealedQuote({
      isPersonalMessage: true,
      canReveal: true,
      usedToday: 0,
      giftCeremonyPending: false,
      latestQuote: { _id: "q-old", text: "Old quote" },
    }),
    false
  );
});

test("resolveQuoteRenderMode falls back cleanly when Fabric canvas fails (renderedImages -> text -> unavailable)", () => {
  const withCanvasAndImage = {
    editorData: { mobile: { elements: [{ type: "textbox", text: "Hi" }] } },
    renderedImages: { mobile: { url: "https://cdn.example.com/fallback.webp" } },
    text: "",
  };
  assert.equal(
    resolveQuoteRenderMode(withCanvasAndImage, {}, { canvasFailed: true }),
    "visual"
  );

  const withCanvasAndTextOnly = {
    editorData: { mobile: { elements: [{ type: "textbox", text: "Hi" }] } },
    renderedImages: null,
    text: "Fallback quote text",
  };
  assert.equal(
    resolveQuoteRenderMode(withCanvasAndTextOnly, {}, { canvasFailed: true }),
    "text"
  );

  const withCanvasOnlyNoFallback = {
    editorData: { mobile: { elements: [{ type: "textbox", text: "Hi" }] } },
    renderedImages: null,
    text: "",
  };
  assert.equal(
    resolveQuoteRenderMode(withCanvasOnlyNoFallback, {}, { canvasFailed: true }),
    "unavailable"
  );
});
