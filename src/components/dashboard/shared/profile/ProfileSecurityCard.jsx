'use client';

import Link from 'next/link';
import {
  CheckCircle2,
  ChevronRight,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  PencilLine,
  RefreshCcw,
  ShieldCheck,
} from 'lucide-react';
import SectionCard from './SectionCard';
import { ProfileInfoRow, ProfileDivider } from './ProfileInfoRow';
import { ProviderBadge } from './ProfileBadge';

/**
 * ProfileSecurityCard — shared Security Center card for User & Admin profiles.
 * Handles local password management, forgot-password reset, OAuth notice,
 * and optional inline Sign Out row.
 */
export default function ProfileSecurityCard({
  provider = 'local',
  onOpenPassword,
  onLogout,
  showSignOutRow = false,
  roleLabel = 'account',
  delay = 0.1,
}) {
  const isProviderLocal = (provider || 'local') === 'local';
  const providerName = provider === 'apple' ? 'Apple' : 'Google';

  return (
    <SectionCard
      icon={ShieldCheck}
      title="Security Center"
      description="Password and authentication protection"
      delay={delay}
    >
      <div className="divide-y divide-border">
        <ProfileInfoRow
          label="Password"
          icon={KeyRound}
          value={
            isProviderLocal ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3 h-3" /> Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/25 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                <Globe className="w-3 h-3" /> Managed by {providerName}
              </span>
            )
          }
        />

        <ProfileDivider />

        {isProviderLocal ? (
          <>
            <ProfileInfoRow label="Change Password" icon={Lock}>
              <button
                type="button"
                onClick={onOpenPassword}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-muted cursor-pointer"
              >
                <PencilLine className="w-3.5 h-3.5" /> Update Password
              </button>
            </ProfileInfoRow>

            <ProfileDivider />

            <ProfileInfoRow label="Reset Password via Email" icon={RefreshCcw}>
              <Link
                href="/forgot-password"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-muted"
              >
                Send Reset Link <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </ProfileInfoRow>
          </>
        ) : (
          <ProfileInfoRow label="Sign-in Method" icon={Globe}>
            <div className="flex flex-wrap items-center sm:justify-end gap-2">
              <span className="text-xs text-muted-foreground">
                This {roleLabel} signs in using {providerName} OAuth
              </span>
              <ProviderBadge provider={provider} />
            </div>
          </ProfileInfoRow>
        )}

        {showSignOutRow && onLogout && (
          <>
            <ProfileDivider />
            <ProfileInfoRow label="Session" icon={LogOut}>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </ProfileInfoRow>
          </>
        )}
      </div>
    </SectionCard>
  );
}
