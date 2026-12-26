/**
 * Shared pure helpers for category lock evaluation and subscription badge visibility.
 * Uses canonical category identifiers/slugs from centralized Category Management.
 */

export function isCategorySubscriberExclusive(category) {
  if (!category) return false;
  return Boolean(
    category.isSubscriberOnly ||
      category.isPremium ||
      category.isExclusive ||
      category.tier === "premium"
  );
}

function normalizeCategoryKey(value) {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase();
}

/**
 * Determines whether a category is locked for the current user:
 * - Premium/subscriber users: all categories unlocked (false).
 * - Free physical tag users with a saved defaultCategory:
 *     only the category matching defaultCategory (by canonical slug/id) is unlocked;
 *     all remaining categories are locked (true).
 * - Free digital-only users or users without defaultCategory:
 *     preserves existing subscriber-exclusive lock check.
 *
 * @param {object | null | undefined} category
 * @param {{ isSubscriber?: boolean, hasPhysicalTag?: boolean, defaultCategory?: string | null }} context
 * @returns {boolean}
 */
export function isCategoryLockedForUser(
  category,
  { isSubscriber = false, hasPhysicalTag = false, defaultCategory = null } = {}
) {
  if (!category) return false;
  if (isSubscriber) return false;

  const normalizedDefault = normalizeCategoryKey(defaultCategory);
  if (hasPhysicalTag && normalizedDefault) {
    const canonicalSlug = normalizeCategoryKey(category.slug);
    const canonicalId = normalizeCategoryKey(String(category.id || category._id || ""));
    if (canonicalSlug && canonicalSlug === normalizedDefault) {
      return false;
    }
    if (canonicalId && canonicalId === normalizedDefault) {
      return false;
    }
    return true;
  }

  return isCategorySubscriberExclusive(category);
}

/**
 * Determines whether the "Inspire+" upgrade badge should be shown on a category card.
 * Always hidden for Premium/subscriber users.
 */
export function shouldShowCategoryUpgradeBadge(category, context = {}) {
  if (context?.isSubscriber) return false;
  return isCategoryLockedForUser(category, context);
}
