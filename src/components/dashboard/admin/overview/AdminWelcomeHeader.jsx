'use client';

import { motion } from 'framer-motion';
import DateRangeDropdown from './DateRangeDropdown';

export default function AdminWelcomeHeader({ selectedRange = '30d', onRangeChange }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-wrap items-center justify-end gap-3"
    >
      {/* Custom Accessible Date Range Dropdown */}
      <DateRangeDropdown selectedRange={selectedRange} onRangeChange={onRangeChange} />

      {/* System Online Badge */}
      <div className="flex items-center gap-2 text-xs font-medium text-foreground-secondary bg-card rounded-xl px-3.5 py-2.5 border border-border shadow-sm">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
        System Online
      </div>
    </motion.div>
  );
}
