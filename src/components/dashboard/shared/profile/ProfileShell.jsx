'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

/**
 * ProfileShell — shared responsive layout wrapper for User & Admin profiles.
 * Provides consistent header spacing, unsaved/error banners, full-width hero slot,
 * and a responsive 2-column desktop grid (8 cols main / 4 cols sidebar).
 */
export default function ProfileShell({
  title,
  subtitle,
  variant = 'user',
  hasUnsaved = false,
  unsavedMessage = 'You have unsaved changes. Save or cancel before leaving.',
  saveError = null,
  hero,
  main,
  sidebar,
}) {
  const containerClass =
    variant === 'admin'
      ? 'w-full p-4 sm:p-6 lg:p-8 pb-24 space-y-5'
      : 'w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 space-y-5';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="min-h-screen bg-background"
    >
      <div className={containerClass}>
        {/* Page title */}
        {(title || subtitle) && (
          <div className="min-w-0">
            {title && (
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1">
                {subtitle}
              </p>
            )}
          </div>
        )}

        {/* Unsaved changes banner */}
        <AnimatePresence>
          {hasUnsaved && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2.5 rounded-xl border border-warning-border bg-warning-subtle px-4 py-3 text-xs sm:text-sm text-warning">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{unsavedMessage}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Save error banner */}
        <AnimatePresence>
          {saveError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div
                className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs sm:text-sm text-destructive"
                role="alert"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero section */}
        {hero}

        {/* Two-column desktop layout / single-column mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className={sidebar ? 'lg:col-span-8 space-y-6 min-w-0' : 'lg:col-span-12 space-y-6 min-w-0'}>
            {main}
          </div>
          {sidebar && (
            <div className="lg:col-span-4 space-y-6 min-w-0">
              {sidebar}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
