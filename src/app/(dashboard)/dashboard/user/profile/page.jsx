'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AtSign,
  Camera,
  CheckCircle2,
  ChevronRight,
  Crown,
  Info,
  Loader2,
  Lock,
  Mail,
  Save,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useSubscriptionStore } from '@/store/subscriptionStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { formatMemberSince } from '@/utils/sidebar.utils';
import {
  ChangePasswordDialog,
  MembershipBadge,
  ProfileBadge,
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

function accountTypeLabel(role) {
  if (role === 'admin') return 'Administrator';
  if (role === 'moderator') return 'Moderator';
  return 'Standard';
}

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuthStore();
  const { mySubscriptions, fetchMySubscriptions } = useSubscriptionStore();

  // ---------- View / Edit mode ----------
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [originalName, setOriginalName] = useState('');
  const [nameError, setNameError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // ---------- Avatar state ----------
  const [avatarPending, setAvatarPending] = useState(false);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  // ---------- Change password modal ----------
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const avatarUploaderRef = useRef(null);
  const hasCurrentAvatar = Boolean(user?.profileImage?.url || user?.profileImage);

  // ---------- Subscription ----------
  useEffect(() => {
    fetchMySubscriptions().catch(() => {});
  }, [fetchMySubscriptions]);

  const isPremium = useMemo(() => {
    if (user?.role === 'admin' || user?.role === 'ADMIN') return true;
    if (
      user?.isPremium === true ||
      user?.premium === true ||
      user?.subscriptionTier === 'subscriber' ||
      user?.subscriptionTier === 'premium' ||
      user?.plan === 'premium' ||
      user?.plan === 'subscriber'
    ) {
      return true;
    }
    if (typeof document !== 'undefined') {
      try {
        const match = document.cookie.match(/(?:^|;\s*)isPremium=([^;]*)/);
        if (match && match[1] === 'true') return true;
      } catch (_) {}
    }
    return Array.isArray(mySubscriptions)
      ? mySubscriptions.some(
          (sub) => sub?.status === 'active' || sub?.status === 'trialing'
        )
      : false;
  }, [user, mySubscriptions]);

  const isAdmin = user?.role === 'admin' || user?.role === 'ADMIN';

  const activeSubscription = useMemo(() => {
    if (!Array.isArray(mySubscriptions)) return null;
    return (
      mySubscriptions.find(
        (sub) => sub?.status === 'active' || sub?.status === 'trialing'
      ) || null
    );
  }, [mySubscriptions]);

  const subscriptionSummary = useMemo(() => {
    if (!activeSubscription) {
      if (isPremium) {
        return {
          plan: 'Premium',
          status: 'active',
          statusLabel: 'Active',
          renewalDate: null,
          billingCycle: 'Monthly',
        };
      }
      return {
        plan: 'Free',
        status: 'inactive',
        statusLabel: 'Not subscribed',
        renewalDate: null,
        billingCycle: '—',
      };
    }
    const cycle = activeSubscription.currentPeriodEnd
      ? new Date(activeSubscription.currentPeriodEnd).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : null;
    return {
      plan: 'Premium',
      status: activeSubscription.status,
      statusLabel:
        activeSubscription.status === 'trialing' ? 'Trial active' : 'Active',
      renewalDate: cycle,
      billingCycle: activeSubscription.billingCycle || 'Monthly',
    };
  }, [activeSubscription, isPremium]);

  // ---------- 30-Day Name Change Cooldown ----------
  const nameCooldownInfo = useMemo(() => {
    if (!user?.nameChangedAt) {
      return { isLocked: false, remainingDays: 0, nextAllowedDate: null };
    }
    if (
      user?.role === 'admin' ||
      user?.role === 'ADMIN' ||
      user?.role === 'moderator'
    ) {
      return { isLocked: false, remainingDays: 0, nextAllowedDate: null };
    }

    const lastChangedTime = new Date(user.nameChangedAt).getTime();
    const cooldownMs = 30 * 24 * 60 * 60 * 1000;
    const nextAllowedTime = lastChangedTime + cooldownMs;
    const now = Date.now();

    if (now < nextAllowedTime) {
      const remainingMs = nextAllowedTime - now;
      const remainingDays = Math.max(
        1,
        Math.ceil(remainingMs / (24 * 60 * 60 * 1000))
      );
      const nextAllowedDate = new Date(nextAllowedTime).toLocaleDateString(
        'en-US',
        {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }
      );
      return { isLocked: true, remainingDays, nextAllowedDate };
    }

    return { isLocked: false, remainingDays: 0, nextAllowedDate: null };
  }, [user?.nameChangedAt, user?.role]);

  // ---------- Sync local state when user loads / changes ----------
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setOriginalName(user.name || '');
      setAvatarRemoved(false);
    }
  }, [user?._id, user?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Unsaved changes guard ----------
  const hasUnsaved = useMemo(
    () =>
      isEditing &&
      (name.trim() !== (originalName || '').trim() ||
        avatarPending ||
        avatarRemoved),
    [isEditing, name, originalName, avatarPending, avatarRemoved]
  );

  useProfileUnsavedGuard(isEditing, hasUnsaved);

  // ---------- Actions ----------
  const handleEnterEdit = useCallback(() => {
    if (user) {
      setName(user.name || '');
      setOriginalName(user.name || '');
    }
    setNameError(null);
    setAvatarPending(false);
    setAvatarRemoved(false);
    setSaveError(null);
    setIsEditing(true);
  }, [user]);

  const handleCancel = useCallback(() => {
    if (user) {
      setName(user.name || '');
      setOriginalName(user.name || '');
    }
    avatarUploaderRef.current?.reset?.();
    setNameError(null);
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
      if (trimmedName.length < 2) {
        setNameError('Name must be at least 2 characters.');
        return;
      }

      setNameError(null);
      setSaving(true);
      setSaveError(null);

      try {
        // 1) Upload staged avatar (if any)
        if (
          avatarUploaderRef.current?.hasPending?.() &&
          !avatarUploaderRef.current?.hasRemoval?.()
        ) {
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

        // 2) Persist name if modified
        const isNameModified = trimmedName !== (originalName || '').trim();
        if (isNameModified) {
          const res = await api.patch('/auth/update-profile', {
            name: trimmedName,
          });
          const updated = res.data?.data;
          if (updated) {
            updateUser(updated);
            setOriginalName(updated.name || trimmedName);
          }
        }

        setAvatarPending(false);
        setAvatarRemoved(false);
        setIsEditing(false);
        toast.success('Profile updated!');
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to update profile';
        setSaveError(message);
        toast.error(message);
      } finally {
        setSaving(false);
      }
    },
    [name, originalName, saving, avatarUploading, updateUser]
  );

  const handleLogout = useCallback(async () => {
    await logout();
  }, [logout]);

  if (!user) {
    return <ProfileSkeleton variant="user" />;
  }

  return (
    <>
      <ProfileShell
        title="User Profile"
        variant="user"
        hasUnsaved={hasUnsaved}
        saveError={saveError}
        hero={
          <ProfileHero
            name={user.name}
            email={user.email}
            isEmailVerified={Boolean(user.isEmailVerified)}
            memberSinceLabel={
              user.createdAt
                ? `Member since ${formatMemberSince(user.createdAt)}`
                : null
            }
            badges={
              <>
                <MembershipBadge isPremium={isPremium} isAdmin={isAdmin} />
                <ProviderBadge provider={user.provider} />
                {user.role === 'moderator' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                    <ShieldCheck className="w-3.5 h-3.5" /> Moderator
                  </span>
                )}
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
            {/* Account Information */}
            <SectionCard
              icon={User}
              title="Account Information"
              description="Your basic account details"
              delay={0.05}
            >
              {isEditing ? (
                <form onSubmit={handleSave} noValidate className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="user-profile-name"
                        className="block text-xs font-medium text-muted-foreground mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="user-profile-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (nameError) setNameError(null);
                        }}
                        disabled={nameCooldownInfo.isLocked}
                        maxLength={50}
                        placeholder="Your name"
                        aria-invalid={Boolean(nameError)}
                        className={`h-10 w-full rounded-md border px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-colors ${
                          nameCooldownInfo.isLocked
                            ? 'border-border bg-muted/50 text-muted-foreground cursor-not-allowed select-none'
                            : nameError
                            ? 'border-destructive bg-background focus:border-destructive focus:ring-destructive/20'
                            : 'border-border bg-background focus:border-primary focus:ring-ring/30'
                        }`}
                      />
                      {nameError ? (
                        <p className="mt-1.5 text-xs text-destructive" role="alert">
                          {nameError}
                        </p>
                      ) : nameCooldownInfo.isLocked ? (
                        <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-warning">
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>
                            Available in {nameCooldownInfo.remainingDays}{' '}
                            {nameCooldownInfo.remainingDays === 1 ? 'day' : 'days'} (
                            {nameCooldownInfo.nextAllowedDate})
                          </span>
                        </p>
                      ) : (
                        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Info className="w-3 h-3 shrink-0" />
                          <span>You can only change your name once every 30 days.</span>
                        </p>
                      )}
                    </div>

                    {/* Email (read-only) */}
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                        Email Address
                      </label>
                      <div className="h-10 w-full rounded-md border border-border bg-muted/50 px-3.5 flex items-center justify-between gap-2 text-sm text-muted-foreground">
                        <span className="truncate">{user.email}</span>
                        <span className="text-[11px] shrink-0">Read-only</span>
                      </div>
                    </div>
                  </div>

                  {/* Profile photo controls */}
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

                  <ProfileInfoRow label="Email" icon={Mail}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-muted-foreground break-all">{user.email}</span>
                      {!user.isEmailVerified && (
                        <Link
                          href="/verify-email"
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-muted"
                        >
                          Verify Email
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </ProfileInfoRow>

                  <ProfileDivider />

                  <ProfileInfoRow label="Account Type" icon={ShieldCheck}>
                    <span className="capitalize">{accountTypeLabel(user.role)}</span>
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
              onLogout={handleLogout}
              showSignOutRow
              roleLabel="account"
              delay={0.1}
            />
          </>
        }
        sidebar={
          <SectionCard
            icon={Crown}
            title="Premium Membership"
            description="Your subscription at a glance"
            delay={0.08}
            action={
              isPremium && (
                <ProfileBadge icon={Crown} tone="premium">
                  Premium
                </ProfileBadge>
              )
            }
          >
            <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-4">
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-warning-border bg-warning-subtle">
                  <Crown className="w-5 h-5 text-warning" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Current Plan
                  </p>
                  <p className="text-lg font-bold tracking-tight text-foreground">
                    {subscriptionSummary.plan}
                  </p>
                </div>
              </div>

              <div className="pt-1">
                {isPremium ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    {subscriptionSummary.statusLabel}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Free plan
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Billing Cycle
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">
                    {subscriptionSummary.billingCycle}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Renewal Date
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">
                    {subscriptionSummary.renewalDate || '—'}
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-3.5 text-xs leading-relaxed text-muted-foreground">
              {isPremium
                ? 'Your premium membership is active — enjoy unlimited inspiration, all categories, and an ad-free experience.'
                : 'Upgrade to Premium for unlimited quotes, all categories, and an elevated experience.'}
            </p>

            <Link
              href="/dashboard/user/premium"
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              {isPremium ? 'Manage Subscription' : 'View Plans'}
              <ChevronRight className="w-4 h-4" />
            </Link>
          </SectionCard>
        }
      />

      <ChangePasswordDialog
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        idPrefix="user-pw"
      />
    </>
  );
}
