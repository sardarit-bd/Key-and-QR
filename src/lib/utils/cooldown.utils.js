/**
 * Cooldown utilities for consistent 24-hour quote reveal availability
 * across DashboardHome, LatestInspirationCard, and PublicQuoteDisplay.
 */

export function formatRemainingTime(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

export function getNextResetTimestamp(usage) {
  const raw = usage?.nextAvailableAt || usage?.nextResetTime || null;
  if (!raw) return null;
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : null;
}

/**
 * Evaluates live cooldown state against current wall-clock time so stale
 * cached `isLimitReached: true` payloads automatically unlock at expiration.
 */
export function resolveLiveDailyUsage(dailyUsage, nowMs = Date.now()) {
  if (!dailyUsage) return null;

  // Lifetime digital trial exhaustion does not expire after 24 hours.
  if (dailyUsage.isDigitalOnly && dailyUsage.isTrialExhausted) {
    return {
      ...dailyUsage,
      remainingMs: 0,
      formattedRemaining: null,
      isExpired: false,
    };
  }

  const nextMs = getNextResetTimestamp(dailyUsage);
  const hasExpired = Boolean(
    dailyUsage.isLimitReached && nextMs !== null && nowMs >= nextMs
  );

  if (hasExpired) {
    const dailyLimit = dailyUsage.dailyLimit ?? 1;
    return {
      ...dailyUsage,
      usedToday: 0,
      remainingToday: dailyLimit,
      isLimitReached: false,
      nextAvailableAt: null,
      remainingMs: 0,
      formattedRemaining: null,
      isExpired: true,
    };
  }

  const remainingMs =
    dailyUsage.isLimitReached && nextMs !== null
      ? Math.max(0, nextMs - nowMs)
      : 0;

  return {
    ...dailyUsage,
    remainingMs,
    formattedRemaining: formatRemainingTime(remainingMs),
    isExpired: false,
  };
}
