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

  // If the 24h cooldown has expired and a new reveal is available, never force
  // an old quote or gift message to auto-restore and block the reveal screen.
  if (quoteData.canReveal === true && Number(quoteData.usedToday || 0) === 0) {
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

/**
 * Classifies how a revealed quote should be rendered so that a missing
 * visual/text payload never falls through to a blank heart-only card.
 *
 * @param {object | null | undefined} activeQuote
 * @param {object | null | undefined} quoteData
 * @returns {"visual" | "text" | "unavailable"}
 */
export function resolveQuoteRenderMode(activeQuote, quoteData, { canvasFailed = false } = {}) {
  const editorData = activeQuote?.editorData || quoteData?.editorData;
  const hasFabricCanvas = Boolean(
    !canvasFailed &&
      editorData &&
      ((editorData.mobile?.elements && editorData.mobile.elements.length > 0) ||
        (editorData.desktop?.elements && editorData.desktop.elements.length > 0) ||
        (editorData.elements && editorData.elements.length > 0))
  );

  const hasRenderedImage = Boolean(
    activeQuote?.renderedImages?.desktop?.url ||
      quoteData?.renderedImages?.desktop?.url ||
      activeQuote?.renderedImages?.mobile?.url ||
      quoteData?.renderedImages?.mobile?.url
  );

  if (hasFabricCanvas || hasRenderedImage) {
    return "visual";
  }

  const rawText = activeQuote?.quote || activeQuote?.text || "";
  if (typeof rawText === "string" && rawText.trim().length > 0) {
    return "text";
  }

  return "unavailable";
}
