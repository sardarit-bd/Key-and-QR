'use client';

import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Calendar,
  Mail,
  PencilLine,
} from 'lucide-react';
import AvatarUploader from './AvatarUploader';

/**
 * ProfileHero — shared profile header card.
 * Remains visually stable between View Mode and Edit Mode:
 * - View Mode shows the Edit Profile button.
 * - Edit Mode keeps the same height/alignment, exposes the compact camera control
 *   on the avatar, and delegates Save/Cancel actions to the Personal Information form.
 */
export default function ProfileHero({
  name,
  email,
  isEmailVerified = false,
  memberSinceLabel,
  badges,
  isEditing = false,
  onEnterEdit,
  avatarUploaderRef,
  onAvatarPendingChange,
  onAvatarRemoved,
  onAvatarUploadStateChange,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="relative overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      {/* Theme-aware decorative header treatment (no cover image upload) */}
      <div className="relative h-24 sm:h-32 w-full bg-gradient-to-r from-muted via-secondary to-muted border-b border-border overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 50%, var(--ring) 0%, transparent 55%), radial-gradient(circle at 85% 30%, var(--primary) 0%, transparent 50%)',
          }}
        />
      </div>

      {/* Content area with overlapping avatar */}
      <div className="px-5 sm:px-8 pb-6 sm:pb-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-16">
          {/* Overlapping Avatar — stays compact in both view & edit modes so Hero height never jumps */}
          <div className="shrink-0 self-start rounded-full ring-4 ring-card bg-card">
            <AvatarUploader
              ref={avatarUploaderRef}
              editing={isEditing}
              compact
              size="lg"
              onPendingChange={onAvatarPendingChange}
              onRemoved={onAvatarRemoved}
              onUploadStateChange={onAvatarUploadStateChange}
            />
          </div>

          {/* Right action area — Edit Profile in view mode, subtle status badge in edit mode */}
          <div className="flex items-center sm:pb-1 w-full sm:w-auto">
            {isEditing ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                <PencilLine className="w-3.5 h-3.5" />
                Editing Profile
              </span>
            ) : (
              <button
                type="button"
                onClick={onEnterEdit}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98] cursor-pointer"
              >
                <PencilLine className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </div>

        {/* Identity details */}
        <div className="mt-4 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words">
              {name}
            </h2>
            {isEmailVerified ? (
              <span
                title="Email Verified"
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
              >
                <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                Verified
              </span>
            ) : (
              <span
                title="Email Not Verified"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                Unverified
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-muted-foreground">
            {email && (
              <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{email}</span>
              </span>
            )}
            {memberSinceLabel && (
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{memberSinceLabel}</span>
              </span>
            )}
          </div>

          {badges && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {badges}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
