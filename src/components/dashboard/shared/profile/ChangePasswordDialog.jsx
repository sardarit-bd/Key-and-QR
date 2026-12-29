'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Loader2, Lock, Save, X } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import PasswordInput from './PasswordInput';
import PasswordStrengthMeter, { scorePassword } from './PasswordStrengthMeter';

// Matches backend auth.validation.js PASSWORD_PATTERN:
// 8+ chars, at least 1 uppercase, 1 lowercase, 1 number
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/;

/**
 * ChangePasswordDialog — shared password update modal for User & Admin profiles.
 * Enforces backend-aligned password requirements and uses semantic theme tokens.
 */
export default function ChangePasswordDialog({ open, onClose, idPrefix = 'profile-pw' }) {
  const [pwOld, setPwOld] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwChanging, setPwChanging] = useState(false);
  const [pwError, setPwError] = useState(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (open) {
      setPwOld('');
      setPwNew('');
      setPwConfirm('');
      setPwError(null);
      setPwSuccess(false);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [open]);

  const handleClose = useCallback(() => {
    if (pwChanging) return;
    onClose?.();
  }, [pwChanging, onClose]);

  const handleSubmit = useCallback(async () => {
    setPwError(null);
    setPwSuccess(false);

    if (!pwOld) return setPwError('Current password is required.');
    if (pwNew.length < 8) {
      return setPwError('New password must be at least 8 characters.');
    }
    if (!PASSWORD_PATTERN.test(pwNew) || scorePassword(pwNew).score < 3) {
      return setPwError(
        'Password must be at least 8 characters with uppercase, lowercase, and a number.'
      );
    }
    if (pwNew !== pwConfirm) return setPwError('New passwords do not match.');
    if (pwOld === pwNew) {
      return setPwError('New password must be different from current password.');
    }

    setPwChanging(true);
    try {
      await api.post('/auth/change-password', {
        oldPassword: pwOld,
        newPassword: pwNew,
      });
      setPwSuccess(true);
      toast.success('Password updated successfully.');
      timerRef.current = setTimeout(() => {
        onClose?.();
      }, 900);
    } catch (err) {
      const message =
        err.response?.data?.message || 'Failed to change password. Please verify your current password.';
      setPwError(message);
    } finally {
      setPwChanging(false);
    }
  }, [pwOld, pwNew, pwConfirm, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${idPrefix}-title`}
          >
            <div className="flex items-center justify-between border-b border-border pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground border border-border">
                  <Lock className="w-4 h-4" />
                </span>
                <h3 id={`${idPrefix}-title`} className="text-base font-semibold text-foreground">
                  Change Password
                </h3>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={pwChanging}
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pwError && !pwSuccess && (
              <div
                className="p-3 rounded-lg bg-destructive/10 border border-destructive/25 text-xs text-destructive flex items-center gap-2"
                role="alert"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{pwError}</span>
              </div>
            )}

            {pwSuccess ? (
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center py-6 text-center"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                </span>
                <h4 className="mt-3 text-sm font-semibold text-foreground">
                  Password updated!
                </h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your new password is now active.
                </p>
              </motion.div>
            ) : (
              <>
                <div className="space-y-3.5">
                  <PasswordInput
                    id={`${idPrefix}-current`}
                    label="Current Password"
                    value={pwOld}
                    onChange={(e) => setPwOld(e.target?.value ?? e)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    hasError={!!pwError}
                  />

                  <div className="space-y-2">
                    <PasswordInput
                      id={`${idPrefix}-new`}
                      label="New Password"
                      value={pwNew}
                      onChange={(e) => setPwNew(e.target?.value ?? e)}
                      placeholder="Min 8 chars, upper, lower & number"
                      autoComplete="new-password"
                      hasError={!!pwError}
                    />
                    {pwNew && <PasswordStrengthMeter password={pwNew} />}
                  </div>

                  <PasswordInput
                    id={`${idPrefix}-confirm`}
                    label="Confirm New Password"
                    value={pwConfirm}
                    onChange={(e) => setPwConfirm(e.target?.value ?? e)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    hasError={!!pwError}
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={pwChanging}
                    className="sm:flex-1 px-4 py-2.5 rounded-md border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={pwChanging || !pwOld || !pwNew || !pwConfirm}
                    className="sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                  >
                    {pwChanging ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {pwChanging ? 'Updating…' : 'Update Password'}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
