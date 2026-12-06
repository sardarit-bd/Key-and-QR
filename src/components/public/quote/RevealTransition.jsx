"use client";

import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";

/**
 * Branded ~2-second reveal transition ("A moment for you").
 * Shared across physical QR scan and dashboard reveal flows.
 */
export default function RevealTransition({ isVisible, message = "A moment for you" }) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="reveal-transition"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 backdrop-blur-xl px-6 text-center select-none"
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: [0.88, 1.04, 1], opacity: 1 }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-white/5 shadow-[0_0_50px_rgba(255,255,255,0.12)]"
          >
            <Image
              src="/logo/white-logo-1.png"
              alt="MyInspireTag"
              width={56}
              height={56}
              className="object-contain"
              priority
            />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="font-serif italic text-2xl sm:text-3xl text-white tracking-wide"
          >
            {message}
          </motion.p>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.8, ease: "easeInOut" }}
            className="mt-6 h-0.5 w-32 origin-left rounded-full bg-white/40"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
