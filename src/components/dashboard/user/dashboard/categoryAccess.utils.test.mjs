import test from "node:test";
import assert from "node:assert/strict";
import {
  isCategoryLockedForUser,
  shouldShowCategoryUpgradeBadge,
} from "./categoryAccess.utils.js";

const SAMPLE_CATEGORIES = [
  { id: "c1", slug: "faith", name: "Faith & Spirit", isPremium: false },
  { id: "c2", slug: "love", name: "Love & Kindness", isPremium: true },
  { id: "c3", slug: "strength", name: "Inner Strength", isPremium: false },
];

test("Premium user: every category is unlocked and upgrade badges are hidden", () => {
  const ctx = { isSubscriber: true, hasPhysicalTag: true, defaultCategory: "faith" };
  for (const cat of SAMPLE_CATEGORIES) {
    assert.equal(isCategoryLockedForUser(cat, ctx), false);
    assert.equal(shouldShowCategoryUpgradeBadge(cat, ctx), false);
  }
});

test("Free physical tag user: matching defaultCategory is unlocked and all others are locked", () => {
  const ctx = { isSubscriber: false, hasPhysicalTag: true, defaultCategory: "love" };

  // Even if the selected defaultCategory has isPremium: true, it is unlocked for the tag owner
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[1], ctx), false);
  assert.equal(shouldShowCategoryUpgradeBadge(SAMPLE_CATEGORIES[1], ctx), false);

  // All remaining categories are locked and show the Inspire+ badge
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[0], ctx), true);
  assert.equal(shouldShowCategoryUpgradeBadge(SAMPLE_CATEGORIES[0], ctx), true);
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[2], ctx), true);
  assert.equal(shouldShowCategoryUpgradeBadge(SAMPLE_CATEGORIES[2], ctx), true);
});

test("Category slug/display-name mismatch and case normalization are handled via canonical slug", () => {
  const ctx = { isSubscriber: false, hasPhysicalTag: true, defaultCategory: "  FAITH  " };
  // Display name is "Faith & Spirit", canonical slug is "faith"
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[0], ctx), false);
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[2], ctx), true);
});

test("Free digital-only user preserves existing subscriber-exclusive category lock behavior", () => {
  const ctx = { isSubscriber: false, hasPhysicalTag: false, defaultCategory: null };
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[0], ctx), false);
  assert.equal(shouldShowCategoryUpgradeBadge(SAMPLE_CATEGORIES[0], ctx), false);
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[1], ctx), true);
  assert.equal(shouldShowCategoryUpgradeBadge(SAMPLE_CATEGORIES[1], ctx), true);
});

test("Missing or null defaultCategory falls back to existing subscriber-exclusive behavior without accidental unlocking", () => {
  const ctx = { isSubscriber: false, hasPhysicalTag: true, defaultCategory: null };
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[0], ctx), false);
  assert.equal(isCategoryLockedForUser(SAMPLE_CATEGORIES[1], ctx), true);
});
