/**
 * Utilities for parsing and paginating available physical QR tags
 * returned by GET /api/v1/tags?unused=true
 */

export const PAGE_SIZE_OPTIONS = [20, 50, 100];
export const DEFAULT_PAGE_SIZE = 20;

/**
 * Normalize user search input for QR Tag lookup.
 * Trims leading/trailing whitespace while preserving partial or full codes.
 */
export function normalizeTagSearch(value) {
  return String(value ?? '').trim();
}

/**
 * Parse backend response from adminQuotesService.getAvailableTags().
 * Handles the canonical `{ success, data: { data: [...], meta: {...} } }` shape
 * as well as legacy `{ data: { tags } }`, `{ data: { items } }`, or `{ data: [...] }`.
 */
export function parseAvailableTagsResponse(res, fallbackPage = 1, fallbackLimit = DEFAULT_PAGE_SIZE) {
  const payload = res?.data ?? res ?? {};
  let items = [];

  if (Array.isArray(payload?.data)) {
    items = payload.data;
  } else if (Array.isArray(payload?.tags)) {
    items = payload.tags;
  } else if (Array.isArray(payload?.items)) {
    items = payload.items;
  } else if (Array.isArray(payload)) {
    items = payload;
  }

  const rawMeta = payload?.meta || res?.meta || {};
  const page = Math.max(1, Number(rawMeta.page) || fallbackPage);
  const limit = Math.max(1, Number(rawMeta.limit) || fallbackLimit);
  const total =
    typeof rawMeta.total === 'number' && !Number.isNaN(rawMeta.total)
      ? rawMeta.total
      : items.length;
  const totalPage =
    typeof rawMeta.totalPage === 'number' && !Number.isNaN(rawMeta.totalPage)
      ? Math.max(1, rawMeta.totalPage)
      : Math.max(1, Math.ceil(total / limit));

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPage,
    },
  };
}

/**
 * Compute "Showing X–Y of Z" bounds for pagination display.
 */
export function getShowingRange(page, limit, total, itemCount) {
  if (!total || !itemCount) {
    return { start: 0, end: 0, total: total || 0 };
  }
  const start = (page - 1) * limit + 1;
  const end = Math.min(total, start + itemCount - 1);
  return { start, end, total };
}

/**
 * Build compact page numbers with ellipsis for direct page navigation.
 */
export function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('...');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('...');
  pages.push(totalPages);
  return pages;
}
