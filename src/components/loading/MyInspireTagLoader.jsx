"use client";

import React, { useEffect } from "react";

/**
 * MyInspireTagLoader
 *
 * Self-contained 4-step loading animation component:
 *   1. Fade In        (0.0s – 0.5s)
 *   2. Star Glows     (0.5s – 1.2s)
 *   3. Leaves Breathe (1.2s – 1.8s)
 *   4. Fade Out       (1.8s – 2.35s)
 *
 * Automatically plays on mount and invokes `onComplete` once the fade-out finishes.
 */

const TOTAL_DURATION_MS = 2350;

const SPARKLES = [
  { top: "18%", left: "31%", size: 2.5, delay: "0.55s" },
  { top: "14%", left: "65%", size: 2, delay: "0.65s" },
  { top: "30%", left: "24%", size: 2, delay: "0.72s" },
  { top: "28%", left: "76%", size: 2.5, delay: "0.60s" },
  { top: "40%", left: "18%", size: 1.8, delay: "0.78s" },
  { top: "42%", left: "81%", size: 1.8, delay: "0.68s" },
];

export default function MyInspireTagLoader({
  onComplete,
  className = "",
  fullScreen = true,
}) {
  useEffect(() => {
    if (!onComplete) return;
    const timer = setTimeout(() => {
      onComplete();
    }, TOTAL_DURATION_MS);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading your quote"
      className={`relative flex ${
        fullScreen ? "min-h-screen w-full" : "h-full w-full"
      } flex-col items-center justify-between overflow-hidden px-6 py-10 sm:py-12 ${className}`}
      style={{
        backgroundColor: "#0B0B0B",
        backgroundImage:
          "radial-gradient(circle at 50% 48%, rgba(255, 245, 225, 0.09) 0%, #0B0B0B 68%)",
        color: "#FFFFFF",
      }}
    >
      <style>{`
        @keyframes mitContainerSequence {
          0%    { opacity: 0; }
          21%   { opacity: 1; }
          76.6% { opacity: 1; }
          100%  { opacity: 0; }
        }

        @keyframes mitStarGlow {
          0%, 21% {
            filter: brightness(0.95);
            transform: scale(0.97);
          }
          42% {
            filter: brightness(1.24);
            transform: scale(1.06);
          }
          76% {
            filter: brightness(1.16);
            transform: scale(1.03);
          }
          100% {
            filter: brightness(1);
            transform: scale(1);
          }
        }

        @keyframes mitStarHalo {
          0%, 21% { opacity: 0; transform: translate(-50%, -50%) scale(0.75); }
          42%     { opacity: 1; transform: translate(-50%, -50%) scale(1.04); }
          76%     { opacity: 0.88; transform: translate(-50%, -50%) scale(1.0); }
          100%    { opacity: 0; transform: translate(-50%, -50%) scale(0.85); }
        }

        @keyframes mitFloorGlow {
          0%   { opacity: 0; }
          25%  { opacity: 0.45; }
          45%  { opacity: 0.9; }
          76%  { opacity: 0.8; }
          100% { opacity: 0; }
        }

        @keyframes mitSparkle {
          0%   { opacity: 0; transform: translateY(2px) scale(0.6); }
          35%  { opacity: 0.75; transform: translateY(-2px) scale(1); }
          75%  { opacity: 0.45; transform: translateY(-4px) scale(0.85); }
          100% { opacity: 0; transform: translateY(-6px) scale(0.5); }
        }

        @keyframes mitLeafLeftBreathe {
          0%, 51% { transform: scale(1) rotate(0deg); }
          64%     { transform: scale(1.045) rotate(-2.6deg); }
          76.6%   { transform: scale(1) rotate(0deg); }
          100%    { transform: scale(1) rotate(0deg); }
        }

        @keyframes mitLeafRightBreathe {
          0%, 51% { transform: scale(1) rotate(0deg); }
          64%     { transform: scale(1.045) rotate(2.6deg); }
          76.6%   { transform: scale(1) rotate(0deg); }
          100%    { transform: scale(1) rotate(0deg); }
        }

        .mit-sequence-root {
          animation: mitContainerSequence 2.35s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
        .mit-star {
          animation: mitStarGlow 2.35s ease-in-out forwards;
        }
        .mit-star-halo {
          animation: mitStarHalo 2.35s ease-in-out forwards;
        }
        .mit-floor-glow {
          animation: mitFloorGlow 2.35s ease-in-out forwards;
        }
        .mit-sparkle {
          opacity: 0;
          animation: mitSparkle 1.35s ease-in-out forwards;
        }
        .mit-leaf-left {
          animation: mitLeafLeftBreathe 2.35s cubic-bezier(0.45, 0.05, 0.55, 0.95) forwards;
        }
        .mit-leaf-right {
          animation: mitLeafRightBreathe 2.35s cubic-bezier(0.45, 0.05, 0.55, 0.95) forwards;
        }

        @media (prefers-reduced-motion: reduce) {
          .mit-leaf-left,
          .mit-leaf-right,
          .mit-sparkle,
          .mit-star {
            animation: none !important;
          }
          .mit-star-halo {
            animation: none !important;
            opacity: 0.45 !important;
          }
          .mit-sequence-root {
            animation: mitContainerSequence 1.6s linear forwards;
          }
        }
      `}</style>

      <div className="mit-sequence-root flex flex-1 w-full flex-col items-center justify-between">
        {/* Top Brand Header */}
        <div className="flex flex-col items-center gap-1.5 pt-2">
          <div className="relative h-10 w-10 overflow-hidden">
            <img
              src="/favicon.png"
              alt="MyInspireTag mark"
              draggable={false}
              className="h-full w-full object-contain"
              style={{
                clipPath: "inset(14% 15% 4.8% 15%)",
                filter: "brightness(1.06)",
              }}
            />
          </div>
          <span
            className="text-lg tracking-wide text-white sm:text-xl"
            style={{
              fontFamily: "var(--font-playfair), Georgia, serif",
            }}
          >
            MyInspireTag
          </span>
        </div>

        {/* Center Animated Sprout & Star */}
        <div className="my-auto flex items-center justify-center py-4">
          <div
            className="relative flex items-center justify-center select-none w-[124px] h-[120px] sm:w-[148px] sm:h-[143px]"
          >
            {/* Soft warm floor reflection beneath the stem */}
            <div
              aria-hidden="true"
              className="mit-floor-glow pointer-events-none"
              style={{
                position: "absolute",
                bottom: "-18%",
                left: "50%",
                transform: "translateX(-50%)",
                width: "160%",
                height: "46%",
                background:
                  "radial-gradient(ellipse at center, rgba(255,244,220,0.22) 0%, rgba(255,244,220,0.07) 35%, rgba(255,244,220,0) 68%)",
              }}
            />

            {/* Diffused radial halo behind the star (Step 2) */}
            <div
              aria-hidden="true"
              className="mit-star-halo pointer-events-none"
              style={{
                position: "absolute",
                top: "31%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "260%",
                height: "260%",
                background:
                  "radial-gradient(circle, rgba(255,248,228,0.44) 0%, rgba(255,240,206,0.20) 18%, rgba(255,232,190,0.06) 38%, rgba(255,232,190,0) 62%)",
              }}
            />

            {/* Subtle ambient light motes around the star */}
            {SPARKLES.map((dot, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className="mit-sparkle pointer-events-none"
                style={{
                  position: "absolute",
                  top: dot.top,
                  left: dot.left,
                  width: `${dot.size}px`,
                  height: `${dot.size}px`,
                  borderRadius: "9999px",
                  backgroundColor: "rgba(255, 248, 232, 0.78)",
                  boxShadow: "0 0 6px rgba(255,244,218,0.65)",
                  animationDelay: dot.delay,
                }}
              />
            ))}

            {/* Layer 1: Original Stem */}
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              style={{
                clipPath: "inset(75% 44% 4.8% 44%)",
                filter: "brightness(1.06)",
              }}
            />

            {/* Layer 2: Original Left Leaf (Step 3 breathing motion) */}
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="mit-leaf-left pointer-events-none absolute inset-0 h-full w-full object-contain"
              style={{
                clipPath: "polygon(15% 47%, 49.7% 47%, 49.7% 80%, 15% 80%)",
                transformOrigin: "49.7% 78%",
                filter: "brightness(1.06)",
              }}
            />

            {/* Layer 3: Original Right Leaf (Step 3 breathing motion) */}
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="mit-leaf-right pointer-events-none absolute inset-0 h-full w-full object-contain"
              style={{
                clipPath: "polygon(50.3% 47%, 85% 47%, 85% 80%, 50.3% 80%)",
                transformOrigin: "50.3% 78%",
                filter: "brightness(1.06)",
              }}
            />

            {/* Layer 4: Original Star (Step 2 warm glow illumination) */}
            <img
              src="/favicon.png"
              alt="MyInspireTag sprout logo"
              draggable={false}
              className="mit-star pointer-events-none absolute inset-0 h-full w-full object-contain"
              style={{
                clipPath: "inset(16% 33% 51% 33%)",
                transformOrigin: "50% 33%",
                filter: "brightness(1.06)",
              }}
            />
          </div>
        </div>

        {/* Bottom Minimal Typography */}
        <div className="flex flex-col items-center gap-2 pb-4 text-center">
          <h2
            className="text-2xl font-normal tracking-tight text-white sm:text-3xl"
            style={{
              fontFamily: "var(--font-playfair), Georgia, serif",
            }}
          >
            A moment for you.
          </h2>
          <p
            className="text-xs font-light tracking-wide sm:text-sm"
            style={{
              fontFamily: "var(--font-inter), system-ui, sans-serif",
              color: "rgba(248, 245, 238, 0.72)",
            }}
          >
            Your quote is almost ready.
          </p>
        </div>
      </div>
    </div>
  );
}

