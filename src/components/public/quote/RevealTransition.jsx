"use client";

import MyInspireTagLoader from "@/components/loading/MyInspireTagLoader";

/**
 * Full-screen branded reveal loading animation overlay.
 * Renders the approved MyInspireTagLoader (2.35s 4-step sequence)
 * across both physical QR scan and dashboard reveal flows.
 */
export default function RevealTransition({ isVisible, onComplete }) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0B0B] select-none">
      <MyInspireTagLoader onComplete={onComplete} fullScreen={true} />
    </div>
  );
}
