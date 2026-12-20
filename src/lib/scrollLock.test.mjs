import test from "node:test";
import assert from "node:assert/strict";
import {
  lockBodyScroll,
  unlockBodyScroll,
  resetBodyScrollLock,
  getActiveScrollLockCount,
} from "./scrollLock.js";

function createMockDoc(initialOverflow = "") {
  const attrs = new Set(["data-scroll-locked"]);
  return {
    body: {
      style: { overflow: initialOverflow, pointerEvents: "" },
      removeAttribute(name) {
        attrs.delete(name);
      },
      hasAttribute(name) {
        return attrs.has(name);
      },
    },
  };
}

test("locks and restores body overflow cleanly for a single overlay", () => {
  const doc = createMockDoc("");
  resetBodyScrollLock(doc);

  const release = lockBodyScroll(doc);
  assert.equal(doc.body.style.overflow, "hidden");
  assert.equal(getActiveScrollLockCount(), 1);

  release();
  assert.equal(doc.body.style.overflow, "");
  assert.equal(getActiveScrollLockCount(), 0);
});

test("keeps body locked when nested overlays close out of order until the last one closes", () => {
  const doc = createMockDoc("auto");
  resetBodyScrollLock(doc);
  doc.body.style.overflow = "auto";

  const releaseOuter = lockBodyScroll(doc);
  const releaseInner = lockBodyScroll(doc);
  assert.equal(getActiveScrollLockCount(), 2);
  assert.equal(doc.body.style.overflow, "hidden");

  // Closing outer while inner is still open must NOT unlock scrolling
  releaseOuter();
  assert.equal(getActiveScrollLockCount(), 1);
  assert.equal(doc.body.style.overflow, "hidden");

  // Calling releaseOuter again is a safe no-op
  releaseOuter();
  assert.equal(getActiveScrollLockCount(), 1);
  assert.equal(doc.body.style.overflow, "hidden");

  // Closing inner restores original overflow
  releaseInner();
  assert.equal(getActiveScrollLockCount(), 0);
  assert.equal(doc.body.style.overflow, "auto");
});

test("resetBodyScrollLock clears stuck locks and removes data-scroll-locked on route transition", () => {
  const doc = createMockDoc("");
  lockBodyScroll(doc);
  lockBodyScroll(doc);
  assert.equal(getActiveScrollLockCount(), 2);

  resetBodyScrollLock(doc);
  assert.equal(getActiveScrollLockCount(), 0);
  assert.equal(doc.body.style.overflow, "");
  assert.equal(doc.body.style.pointerEvents, "auto");
  assert.equal(doc.body.hasAttribute("data-scroll-locked"), false);
});

test("unlockBodyScroll never drops below 0", () => {
  const doc = createMockDoc("");
  resetBodyScrollLock(doc);
  unlockBodyScroll(doc);
  assert.equal(getActiveScrollLockCount(), 0);
});
