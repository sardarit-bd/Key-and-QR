"use client";

import { X, Sparkles, Heart, Share2, Gift, Crown, BookOpen, RefreshCw } from "lucide-react";

const ITEMS = [
  {
    icon: RefreshCw,
    title: "Reveal New Quote",
    body: "Tap Reveal New Quote whenever your next quote is ready. Simply scanning or viewing your current quote never uses a reveal.",
  },
  {
    icon: Sparkles,
    title: "Free Experience",
    body: "Physical MyInspireTag owners receive 1 new quote every 24 hours in their chosen inspiration category. Digital accounts include 3 free lifetime trial reveals.",
  },
  {
    icon: Crown,
    title: "MyInspireTag+",
    body: "Unlock additional daily reveals, choose from all inspiration categories or Surprise Me, and enjoy Reflect.",
  },
  {
    icon: Heart,
    title: "Save & Collection",
    body: "All registered users can save favorite quotes and revisit them anytime in their Collection.",
  },
  {
    icon: Share2,
    title: "Share",
    body: "Share any inspirational quote with friends and loved ones in a single tap.",
  },
  {
    icon: Gift,
    title: "Gift Message",
    body: "Gifted tags include a personal dedication that stays accessible from the gift icon without replacing your daily quote.",
  },
  {
    icon: BookOpen,
    title: "Reflect",
    body: "Pause and reflect on the message that spoke to you today.",
  },
];

export default function HowItWorksModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl border border-white/15 bg-neutral-950 p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close How It Works"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition cursor-pointer"
        >
          <X size={16} />
        </button>

        <h3 className="text-lg font-semibold tracking-tight text-white mb-1">
          How It Works
        </h3>
        <p className="text-xs text-white/60 mb-5">
          Everything you need to know about your MyInspireTag experience.
        </p>

        <div className="space-y-3.5">
          {ITEMS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                <Icon size={14} />
              </span>
              <div>
                <h4 className="text-xs font-semibold text-white">{title}</h4>
                <p className="text-[11px] leading-relaxed text-white/65 mt-0.5">{body}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full h-10 rounded-xl bg-white text-black text-xs font-semibold hover:bg-white/90 transition cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
