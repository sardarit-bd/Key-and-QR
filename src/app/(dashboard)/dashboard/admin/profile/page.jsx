'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  Camera,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { formatMemberSince } from '@/utils/sidebar.utils';
import {
  ChangePasswordDialog,
  ProfileDivider,
  ProfileHero,
  ProfileInfoRow,
  ProfileSecurityCard,
  ProfileShell,
  ProfileSkeleton,
  ProviderBadge,
  SectionCard,
  useProfileUnsavedGuard,
} from '@/components/dashboard/shared/profile';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AdminProfilePage() {
  const { user, updateUser, logout } = useAuthStore();

  // ---------- View / Edit mode ----------
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [originalName, setOriginalName] = useState('');
  const [email, setEmail] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ name: null, email: null });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // ---------- Avatar state ----------
  const [avatarPending, setAvatarPending] = useState(false);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  // ---------- Change password modal ----------
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const avatarUploaderRef = useRef(null);
  const isProviderLocal = (user?.provider || 'local') === 'local';
  const hasCurrentAvatar = Boolean(user?.profileImage?.url || user?.profileImage);

  // ---------- Sync local state when user loads / changes ----------
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setOriginalName(user.name || '');
      setEmail(user.email || '');
      setOriginalEmail(user.email || '');
      setAvatarRemoved(false);
    }
  }, [user?._id, user?.name, user?.email]);

  // ---------- Unsaved changes guard ----------
  const hasUnsaved = useMemo(
    () =>
      isEditing &&
      (name.trim() !== (originalName || '').trim() ||
        email.trim().toLowerCase() !== (originalEmail || '').trim().toLowerCase() ||
        avatarPending ||
        avatarRemoved),
    [isEditing, name, originalName, email, originalEmail, avatarPending, avatarRemoved]
  );

  useProfileUnsavedGuard(isEditing, hasUnsaved);

  // ---------- Actions ----------
  const handleEnterEdit = useCallback(() => {
    if (user) {
      setName(user.name || '');
      setOriginalName(user.name || '');
      setEmail(user.email || '');
      setOriginalEmail(user.email || '');
    }
    setFieldErrors({ name: null, email: null });
    setAvatarPending(false);
    setAvatarRemoved(false);
    setSaveError(null);
    setIsEditing(true);
  }, [user]);

  const handleCancel = useCallback(() => {
    if (user) {
      setName(user.name || '');
      setOriginalName(user.name || '');
      setEmail(user.email || '');
      setOriginalEmail(user.email || '');
    }
    avatarUploaderRef.current?.reset?.();
    setFieldErrors({ name: null, email: null });
    setAvatarPending(false);
    setAvatarRemoved(false);
    setSaveError(null);
    setIsEditing(false);
  }, [user]);

  const handleSave = useCallback(
    async (e) => {
      e?.preventDefault?.();
      if (saving || avatarUploading) return;

      const trimmedName = name.trim();
      const trimmedEmail = email.trim().toLowerCase();
      const nextErrors = { name: null, email: null };

      if (trimmedName.length < 2) {
        nextErrors.name = 'Name must be at least 2 characters.';
      }
      if (isProviderLocal && (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail))) {
        nextErrors.email = 'Please provide a valid email address.';
      }

      if (nextErrors.name || nextErrors.email) {
        setFieldErrors(nextErrors);
        return;
      }

      setFieldErrors({ name: null, email: null });
      setSaving(true);
      setSaveError(null);

      try {
        // 1) Upload staged avatar (if any)
        if (avatarUploaderRef.current?.hasPending?.() && !avatarUploaderRef.current?.hasRemoval?.()) {
          const uploaded = await avatarUploaderRef.current.save();
          if (!uploaded) {
            setSaving(false);
            return;
          }
        }

        // 1b) Persist removal
        if (avatarUploaderRef.current?.hasRemoval?.()) {
          await avatarUploaderRef.current.remove();
        }

        // 2) Persist name/email if modified
        const isNameModified = trimmedName !== (originalName || '').trim();
        const isEmailModified =
          isProviderLocal && trimmedEmail !== (originalEmail || '').trim().toLowerCase();

        if (isNameModified || isEmailModified) {
          const payload = {};
          if (isNameModified) payload.name = trimmedName;
          if (isEmailModified) payload.email = trimmedEmail;

          const res = await api.patch('/auth/update-profile', payload);
          const updated = res.data?.data;
          if (updated) {
            updateUser(updated);
            setOriginalName(updated.name || trimmedName);
            setOriginalEmail(updated.email || trimmedEmail);
          }
        }

        setAvatarPending(false);
        setAvatarRemoved(false);
        setIsEditing(false);
        toast.success('Admin profile updated!');
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to update profile';
        if (err.response?.status === 409) {
          setFieldErrors((prev) => ({ ...prev, email: message }));
        }
        setSaveError(message);
        toast.error(message);
      } finally {
        setSaving(false);
      }
    },
    [name, originalName, email, originalEmail, isProviderLocal, saving, avatarUploading, updateUser]
  );

  const handleLogout = useCallback(async () => {
    await logout();
  }, [logout]);

  if (!user) {
    return <ProfileSkeleton variant="admin" />;
  }

  return (
    <>
      <ProfileShell
        title="Admin Profile"
        variant="admin"
        hasUnsaved={hasUnsaved}
        unsavedMessage="You have unsaved changes. Please save or cancel before navigating away."
        saveError={saveError}
        hero={
          <ProfileHero
            name={user.name}
            email={user.email}
            isEmailVerified={Boolean(user.isEmailVerified)}
            memberSinceLabel={
              user.createdAt ? `Admin since ${formatMemberSince(user.createdAt)}` : null
            }
            badges={
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground">
                  <ShieldCheck className="w-3.5 h-3.5 text-muted-foreground" />
                  Administrator
                </span>
                <ProviderBadge provider={user.provider} />
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              </>
            }
            isEditing={isEditing}
            onEnterEdit={handleEnterEdit}
            avatarUploaderRef={avatarUploaderRef}
            onAvatarPendingChange={setAvatarPending}
            onAvatarRemoved={setAvatarRemoved}
            onAvatarUploadStateChange={setAvatarUploading}
          />
        }
        main={
          <>
            {/* Personal Information */}
            <SectionCard
              icon={User}
              title="Personal Information"
              description="Your administrator profile details"
              delay={0.05}
            >
              {isEditing ? (
                <form onSubmit={handleSave} noValidate className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="admin-profile-name"
                        className="block text-xs font-medium text-muted-foreground mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="admin-profile-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (fieldErrors.name) {
                            setFieldErrors((prev) => ({ ...prev, name: null }));
                          }
                        }}
                        maxLength={50}
                        placeholder="Admin Name"
                        aria-invalid={Boolean(fieldErrors.name)}
                        className={`h-10 w-full rounded-md border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-colors ${
                          fieldErrors.name
                            ? 'border-destructive focus:border-destructive focus:ring-destructive/20'
                            : 'border-border focus:border-primary focus:ring-ring/30'
                        }`}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1.5 text-xs text-destructive" role="alert">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    {/* Email Address */}
                    <div>
                      <label
                        htmlFor="admin-profile-email"
                        className="block text-xs font-medium text-muted-foreground mb-1.5"
                      >
                        Email Address
                      </label>
                      {isProviderLocal ? (
                        <>
                          <input
                            id="admin-profile-email"
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (fieldErrors.email) {
                                setFieldErrors((prev) => ({ ...prev, email: null }));
                              }
                            }}
                            maxLength={100}
                            placeholder="admin@example.com"
                            aria-invalid={Boolean(fieldErrors.email)}
                            className={`h-10 w-full rounded-md border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-colors ${
                              fieldErrors.email
                                ? 'border-destructive focus:border-destructive focus:ring-destructive/20'
                                : 'border-border focus:border-primary focus:ring-ring/30'
                            }`}
                          />
                          {fieldErrors.email && (
                            <p className="mt-1.5 text-xs text-destructive" role="alert">
                              {fieldErrors.email}
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="h-10 w-full rounded-md border border-border bg-muted/50 px-3.5 flex items-center justify-between gap-2 text-sm text-muted-foreground">
                          <span className="truncate">{user.email}</span>
                          <span className="text-[11px] shrink-0">Managed by OAuth</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Read-only metadata & photo actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground">Profile Photo</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {avatarPending && !avatarRemoved
                          ? 'New photo staged — save changes to apply.'
                          : avatarRemoved
                          ? 'Photo marked for removal — save changes to apply.'
                          : 'Click the camera icon on your avatar or use the controls here.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => avatarUploaderRef.current?.openPicker?.()}
                        disabled={saving || avatarUploading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Change Photo
                      </button>
                      {(avatarPending || avatarRemoved) && (
                        <button
                          type="button"
                          onClick={() => avatarUploaderRef.current?.reset?.()}
                          disabled={saving || avatarUploading}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Discard
                        </button>
                      )}
                      {!avatarPending && !avatarRemoved && hasCurrentAvatar && (
                        <button
                          type="button"
                          onClick={() => avatarUploaderRef.current?.stageRemoval?.()}
                          disabled={saving || avatarUploading}
                          className="inline-flex items-center gap-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Form action bar */}
                  <div className="pt-4 border-t border-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={saving || avatarUploading}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving || avatarUploading}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>
                        {saving ? 'Saving…' : avatarUploading ? 'Uploading…' : 'Save Changes'}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="divide-y divide-border">
                  <ProfileInfoRow label="Full Name" icon={User}>
                    <span className="capitalize font-semibold">{user.name}</span>
                  </ProfileInfoRow>

                  <ProfileDivider />

                  <ProfileInfoRow label="Email Address" icon={Mail}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-muted-foreground break-all">{user.email}</span>
                      {user.isEmailVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          Unverified
                        </span>
                      )}
                    </div>
                  </ProfileInfoRow>

                  <ProfileDivider />

                  <ProfileInfoRow label="Login Provider" icon={AtSign}>
                    <ProviderBadge provider={user.provider} />
                  </ProfileInfoRow>
                </div>
              )}
            </SectionCard>

            {/* Security Center */}
            <ProfileSecurityCard
              provider={user.provider}
              onOpenPassword={() => setShowPasswordModal(true)}
              roleLabel="admin account"
              delay={0.1}
            />
          </>
        }
        sidebar={
          <SectionCard
            icon={LogOut}
            title="Account Actions"
            description="Manage your active admin session"
            delay={0.12}
          >
            <p className="text-xs text-muted-foreground leading-relaxed mb-4">
              Safely end your current administrative session on this device.
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-destructive/30 bg-destructive/10 text-destructive text-sm font-medium hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </SectionCard>
        }
      />

      <ChangePasswordDialog
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        idPrefix="admin-pw"
      />
    </>
  );
}
