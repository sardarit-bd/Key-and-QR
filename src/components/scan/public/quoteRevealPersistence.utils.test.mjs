import test from "node:test";
import assert from "node:assert/strict";
import { shouldRestoreRevealedQuote } from "./quoteRevealPersistence.utils.js";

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
