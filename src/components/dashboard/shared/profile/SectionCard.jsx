'use client';

import { motion } from 'framer-motion';

/**
 * SectionCard — premium glass section wrapper used across the profile page.
 * Matches the Overview dashboard card DNA: warm ivory glass in light mode,
 * navy glass in dark, soft shadows, hairline top highlight.
 */
export default function SectionCard({
  icon: Icon,
  title,
  description,
  children,
  action,
  className = '',
  delay = 0,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut', delay }}
      className={`relative overflow-hidden rounded-xl border border-border bg-card p-5 sm:p-6 shadow-sm ${className}`}
    >
      <div className="relative z-10">
        {(title || action) && (
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {Icon && (
                <span className="p-2 rounded-lg bg-muted text-foreground border border-border flex items-center justify-center shrink-0">
                  <Icon size={16} className="text-foreground" />
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                  {title}
                </h2>
                {description && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {description}
                  </p>
                )}
              </div>
            </div>
            {action}
          </div>
        )}
        {children}
      </div>
    </motion.section>
  );
}
