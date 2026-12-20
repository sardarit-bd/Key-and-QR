/**
 * Centralized, ref-counted body scroll lock manager.
 *
 * Prevents nested or sequential custom overlays from prematurely unlocking
 * scrolling when one overlay closes while another remains open, and ensures
 * body overflow is cleanly restored when the last overlay closes.
 *
 * Paired with `html { scrollbar-gutter: stable; }` in globals.css so locking
 * scroll never causes horizontal layout shift.
 */

let activeLocks = 0;
let previousBodyOverflow = "";

export function lockBodyScroll(doc = typeof document !== "undefined" ? document : null) {
  if (!doc?.body) return () => {};

  if (activeLocks === 0) {
    previousBodyOverflow = doc.body.style.overflow;
    doc.body.style.overflow = "hidden";
  }
  activeLocks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    unlockBodyScroll(doc);
  };
}

export function unlockBodyScroll(doc = typeof document !== "undefined" ? document : null) {
  if (!doc?.body) return;

  activeLocks = Math.max(0, activeLocks - 1);
  if (activeLocks === 0) {
    doc.body.style.overflow = previousBodyOverflow;
    previousBodyOverflow = "";
  }
}

export function resetBodyScrollLock(doc = typeof document !== "undefined" ? document : null) {
  activeLocks = 0;
  previousBodyOverflow = "";
  if (!doc?.body) return;
  doc.body.style.overflow = "";
  doc.body.style.pointerEvents = "auto";
  doc.body.removeAttribute?.("data-scroll-locked");
}

export function getActiveScrollLockCount() {
  return activeLocks;
}
