/**
 * Determines whether a scanned tag's quote should be restored immediately
 * in the revealed state (e.g. after a page refresh) without requiring
 * another reveal click or consuming another daily reveal.
 *
 * @param {object | null | undefined} quoteData
 * @returns {boolean}
 */
export function shouldRestoreRevealedQuote(quoteData) {
  if (!quoteData || typeof quoteData !== "object") {
    return false;
  }

  if (quoteData.giftCeremonyPending) {
    return false;
  }

  if (quoteData.isPersonalMessage || quoteData.latestQuote?.isPersonalMessage) {
    return true;
  }

  return Boolean(
    quoteData.latestQuote &&
      (!quoteData.canReveal || Number(quoteData.usedToday || 0) > 0)
  );
}
