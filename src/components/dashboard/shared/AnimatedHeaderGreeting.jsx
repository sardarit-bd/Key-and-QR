'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

function getLocalGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

/**
 * AnimatedHeaderGreeting
 *
 * Smoothly alternates between the local time-based greeting
 * ("Good Morning" / "Good Afternoon" / "Good Evening") and the
 * authenticated user's display name.
 * - Fixed line height prevents layout shift during transitions.
 * - Respects `prefers-reduced-motion`.
 */
const NAME_GRADIENT_CLASS =
  'inline-block max-w-full truncate font-semibold bg-clip-text text-transparent ' +
  'bg-[linear-gradient(90deg,#9333ea_0%,#7c3aed_34%,#ec4899_68%,#f97316_100%)] ' +
  'dark:bg-[linear-gradient(90deg,#c084fc_0%,#a78bfa_34%,#f472b6_68%,#fb923c_100%)]';

export default function AnimatedHeaderGreeting({ userName = '', className = '' }) {
  const reduceMotion = useReducedMotion();
  const [greeting, setGreeting] = useState('Good Afternoon');
  const [showName, setShowName] = useState(false);

  const cleanName = typeof userName === 'string' ? userName.trim() : '';

  // Sync greeting to user's local time on mount and every minute
  useEffect(() => {
    const syncGreeting = () => setGreeting(getLocalGreeting());
    syncGreeting();
    const minuteTimer = setInterval(syncGreeting, 60 * 1000);
    return () => clearInterval(minuteTimer);
  }, []);

  // Alternate between greeting and user display name continuously
  useEffect(() => {
    if (!cleanName || reduceMotion) {
      setShowName(false);
      return;
    }
    const toggleTimer = setInterval(() => {
      setShowName((prev) => !prev);
    }, 3200);
    return () => clearInterval(toggleTimer);
  }, [cleanName, reduceMotion]);

  if (reduceMotion) {
    return (
      <div
        className={`flex items-center h-6 overflow-hidden min-w-0 ${className}`}
        aria-live="polite"
      >
        <span className="text-xs sm:text-sm font-medium text-sidebar-foreground/85 truncate flex items-center gap-1 min-w-0">
          <span>{cleanName ? `${greeting},` : greeting}</span>
          {cleanName && <span className={NAME_GRADIENT_CLASS}>{cleanName}</span>}
        </span>
      </div>
    );
  }

  const activeKey = showName && cleanName ? 'name' : 'greeting';
  const activeText = showName && cleanName ? cleanName : greeting;

  return (
    <div
      className={`relative flex items-center h-6 overflow-hidden min-w-0 ${className}`}
      aria-live="polite"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={activeKey}
          initial={{ opacity: 0, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -7 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className={`text-xs sm:text-sm ${
            activeKey === 'name'
              ? NAME_GRADIENT_CLASS
              : 'truncate font-medium text-sidebar-foreground/80'
          }`}
        >
          {activeText}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
