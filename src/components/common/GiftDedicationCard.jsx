"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { lockBodyScroll } from "@/lib/scrollLock";

const GiftIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="28"
    height="28"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
  </svg>
);

const LeafBranch = ({ flip = false }) => (
  <svg
    viewBox="0 0 64 46"
    width="50"
    height="36"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${flip ? "scale-x-[-1]" : ""}`}
  >
    {/* Thin graceful curved main stem angling toward upper-left */}
    <path
      d="M57 39 C 43 32, 30 22, 16 9"
      stroke="#7E867B"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    {/* Terminal top leaf */}
    <path
      d="M16 9 C 11 7.5, 7.5 4.5, 6 1.5 C 10.5 2, 14.5 4.5, 16 9 Z"
      fill="#7E867B"
    />
    {/* Upper pair of elongated olive/eucalyptus leaves */}
    <path
      d="M23 15.5 C 17 15.8, 12 14, 9 11.2 C 14.2 10.6, 19.2 12.2, 23 15.5 Z"
      fill="#7E867B"
    />
    <path
      d="M23.5 15 C 22 10.2, 23 5.5, 25.8 2.8 C 27.2 6.8, 26.4 11.6, 23.5 15 Z"
      fill="#7E867B"
    />
    {/* Middle pair */}
    <path
      d="M33 23.5 C 26.2 24.4, 20.5 22.8, 17 19.8 C 22.8 18.8, 28.6 20.2, 33 23.5 Z"
      fill="#7E867B"
    />
    <path
      d="M33.5 23 C 32 17.6, 33.4 12.6, 36.6 9.8 C 38.2 14.2, 37 19.4, 33.5 23 Z"
      fill="#7E867B"
    />
    {/* Lower pair */}
    <path
      d="M44 31.5 C 37.2 32.8, 31.2 31.4, 27.6 28.6 C 33.4 27.2, 39.4 28.4, 44 31.5 Z"
      fill="#7E867B"
    />
    <path
      d="M44.5 31 C 43.2 25.8, 44.8 21, 48 18.4 C 49.4 22.6, 48 27.6, 44.5 31 Z"
      fill="#7E867B"
    />
  </svg>
);

const HeartIcon = ({ size = 14 }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.7 7.8 3.6 4.8 6.8 4.8c2 0 3.7 1.1 5.2 3.1 1.5-2 3.2-3.1 5.2-3.1 3.2 0 5.1 3.4 4 6.3-1.7 4.8-9.2 9.4-9.2 9.4z" />
  </svg>
);

const CloseIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

// Comprehensive helper to extract a non-empty string value from diverse key formats
const extractText = (val) => {
  if (!val) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof val === "object") {
    return (
      extractText(val.text) ||
      extractText(val.message) ||
      extractText(val.quoteText) ||
      extractText(val.quote) ||
      extractText(val.giftDedication?.text) ||
      extractText(val.giftDedication?.message) ||
      extractText(val.giftDedication?.quote) ||
      extractText(val.giftDedication) ||
      extractText(val.activeQuote?.quote) ||
      extractText(val.activeQuote?.text) ||
      extractText(val.activeQuote) ||
      extractText(val.latestQuote?.text) ||
      extractText(val.latestQuote?.quote) ||
      extractText(val.latestQuote) ||
      extractText(val.inspiration?.text) ||
      extractText(val.inspiration?.quote) ||
      extractText(val.inspiration) ||
      extractText(val.fullText) ||
      extractText(val.previewText) ||
      extractText(val.content) ||
      extractText(val.giftMessage) ||
      extractText(val.personalMessage) ||
      extractText(val.dedicationData) ||
      extractText(val.data) ||
      null
    );
  }
  return String(val).trim() || null;
};

// Comprehensive helper to extract sender name from diverse key formats
const extractSender = (val) => {
  if (!val) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof val === "object") {
    return (
      extractSender(val.senderName) ||
      extractSender(val.giftSenderName) ||
      extractSender(val.from) ||
      extractSender(val.author) ||
      extractSender(val.giftDedication?.senderName) ||
      extractSender(val.giftDedication?.giftSenderName) ||
      extractSender(val.giftDedication?.author) ||
      extractSender(val.dedicationData?.senderName) ||
      extractSender(val.dedicationData?.giftSenderName) ||
      extractSender(val.dedicationData?.author) ||
      extractSender(val.activeQuote?.author) ||
      extractSender(val.latestQuote?.author) ||
      extractSender(val.inspiration?.author) ||
      extractSender(val.quote?.author) ||
      null
    );
  }
  return null;
};

export default function GiftDedicationCard({
  isOpen = true,
  senderName: directSenderName,
  message: directMessage,
  quoteText,
  text,
  quote,
  giftDedication,
  activeQuote,
  latestQuote,
  inspiration,
  data,
  dedicationData,
  onClose,
  ...props
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleClose = () => {
    if (typeof document !== "undefined") {
      document.body.style.removeProperty("overflow");
      document.body.style.removeProperty("position");
      document.body.style.removeProperty("top");
      document.body.style.removeProperty("width");
    }
    onClose?.();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    return lockBodyScroll();
  }, [isOpen]);

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  const message =
    extractText(directMessage) ||
    extractText(quoteText) ||
    extractText(text) ||
    extractText(quote) ||
    extractText(giftDedication) ||
    extractText(dedicationData) ||
    extractText(activeQuote) ||
    extractText(latestQuote) ||
    extractText(inspiration) ||
    extractText(data) ||
    extractText(props?.message) ||
    extractText(props?.quoteText) ||
    extractText(props?.text) ||
    extractText(props?.quote) ||
    extractText(props?.giftDedication) ||
    extractText(props?.activeQuote) ||
    extractText(props?.dedicationData) ||
    "";

  const senderName =
    extractSender(directSenderName) ||
    extractSender(props?.senderName) ||
    extractSender(giftDedication) ||
    extractSender(dedicationData) ||
    extractSender(activeQuote) ||
    extractSender(latestQuote) ||
    extractSender(inspiration) ||
    extractSender(data) ||
    extractSender(props?.author) ||
    "A Loved One";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="personal-gift-modal-title"
    >
      <div
        className="relative w-full max-w-[420px] rounded-[28px] bg-[#F7F5F0] px-5 pt-7 pb-6 sm:px-7 sm:pt-8 sm:pb-7 shadow-[0_24px_60px_rgba(0,0,0,0.42)] text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6B6A65] hover:text-[#1A1917] hover:bg-black/5 transition cursor-pointer"
        >
          <CloseIcon />
        </button>

        {/* Modal Header */}
        <div className="flex flex-col items-center">
          {/* Botanical Leaves + Circular Gift Icon */}
          <div className="flex items-center justify-center gap-3 mb-5">
            <LeafBranch />
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FCFBF9] text-[#1C1B19] shadow-[0_6px_20px_rgba(0,0,0,0.06)]">
              <GiftIcon />
            </div>
            <LeafBranch flip />
          </div>

          <h2
            id="personal-gift-modal-title"
            className="text-[28px] sm:text-[32px] font-medium tracking-tight text-[#171614] leading-tight mb-1.5"
            style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
          >
            Personal Message
          </h2>

          <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.22em] text-[#4E4D49] mb-4">
            FROM {senderName.toUpperCase()}
          </p>

          {/* Sage/Gray Heart Divider */}
          <div className="flex items-center justify-center gap-3 mb-6" aria-hidden="true">
            <span className="h-px w-14 sm:w-16 bg-[#DFDDD6]" />
            <span className="text-[#7E867B]">
              <HeartIcon size={14} />
            </span>
            <span className="h-px w-14 sm:w-16 bg-[#DFDDD6]" />
          </div>
        </div>

        {/* White Message Card */}
        <div className="relative rounded-[20px] bg-[#FCFBF9] border border-[#EAE8E1] shadow-[0_2px_12px_rgba(0,0,0,0.03)] px-7 py-9 sm:px-9 sm:py-11">
          {/* Opening Quotation Mark */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-3.5 left-5 text-5xl leading-none text-[#C8C6C0]"
            style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
          >
            &ldquo;
          </span>

          {/* Closing Quotation Mark */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-1 right-5 text-5xl leading-none text-[#C8C6C0]"
            style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
          >
            &rdquo;
          </span>

          <div className="relative z-10 max-h-56 overflow-y-auto px-1">
            <blockquote
              className="text-[18px] sm:text-[21px] leading-[1.55] text-[#1C1B19] whitespace-pre-wrap break-words"
              style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
            >
              {message}
            </blockquote>

            {senderName && (
              <p className="mt-6 text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] text-[#4E4D49]">
                &mdash; {senderName.toUpperCase()}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
