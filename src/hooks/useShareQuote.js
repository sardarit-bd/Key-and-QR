"use client";

import { useState, useCallback } from "react";

/**
 * Centralized Quote Share Hook
 * Opens the unified Share Quote Modal consistently across Android, iOS, and Desktop
 * so users can explicitly choose between Share Link, Share Image, Download Artwork,
 * Copy Link, or direct social channels (WhatsApp, Facebook, X).
 */
export function useShareQuote() {
  const [isOpen, setIsOpen] = useState(false);
  const [quoteData, setQuoteData] = useState(null);

  const openShareModal = useCallback((data) => {
    setQuoteData(data);
    setIsOpen(true);
  }, []);

  const closeShareModal = useCallback(() => {
    setIsOpen(false);
    setQuoteData(null);
  }, []);

  const shareQuote = useCallback(
    (data) => {
      if (!data) return;
      openShareModal(data);
    },
    [openShareModal]
  );

  return {
    isShareOpen: isOpen,
    shareData: quoteData,
    openShare: openShareModal,
    closeShare: closeShareModal,
    shareQuote,
  };
}

export default useShareQuote;
