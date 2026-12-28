'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { adminQuotesService } from '@/services/dashboard-service/admin-quotes.service';
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  buildPageNumbers,
  getShowingRange,
  normalizeTagSearch,
  parseAvailableTagsResponse,
} from './qrTagSelector.utils';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Keyboard,
  ListFilter,
  Loader2,
  RefreshCw,
  Search,
  Tag,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AssignQrTagModal({ gift, onClose, onAssigned }) {
  const open = Boolean(gift);
  const [availableTags, setAvailableTags] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPage: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loadingTags, setLoadingTags] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [selectedTag, setSelectedTag] = useState(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualTagCode, setManualTagCode] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Monotonically increasing counter to discard stale out-of-order responses
  const requestIdRef = useRef(0);

  const fetchAvailableTags = useCallback(async ({ search = '', pageNum = 1, pageSize = DEFAULT_PAGE_SIZE } = {}) => {
    const reqId = ++requestIdRef.current;
    setLoadingTags(true);
    setFetchError('');
    try {
      const res = await adminQuotesService.getAvailableTags({
        search: normalizeTagSearch(search),
        page: pageNum,
        limit: pageSize,
      });
      if (reqId !== requestIdRef.current) return;
      const parsed = parseAvailableTagsResponse(res, pageNum, pageSize);
      setAvailableTags(parsed.items);
      setMeta(parsed.meta);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      const msg = err?.response?.data?.message || 'Failed to load available QR tags';
      setFetchError(msg);
      setAvailableTags([]);
      setMeta({ page: pageNum, limit: pageSize, total: 0, totalPage: 1 });
    } finally {
      if (reqId === requestIdRef.current) {
        setLoadingTags(false);
      }
    }
  }, []);

  // Reset state whenever modal opens for a new gift
  useEffect(() => {
    if (!open) return;
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
    setLimit(DEFAULT_PAGE_SIZE);
    setSelectedTag(null);
    setManualMode(false);
    setManualTagCode('');
    setCopiedId(null);
    setFetchError('');
  }, [open, gift?._id]);

  // Debounce search input and reset to page 1 on search change
  useEffect(() => {
    if (!open || manualMode) return;
    const normalized = normalizeTagSearch(searchInput);
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== normalized) {
          setPage(1);
        }
        return normalized;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [open, manualMode, searchInput]);

  // Fetch current page whenever open, search, page, or limit changes
  useEffect(() => {
    if (!open || manualMode) return;
    fetchAvailableTags({ search: debouncedSearch, pageNum: page, pageSize: limit });
  }, [open, manualMode, debouncedSearch, page, limit, fetchAvailableTags]);

  const activeTagCode = manualMode
    ? manualTagCode.trim()
    : (selectedTag?.tagCode || '').trim();

  const handlePageSizeChange = (newLimit) => {
    setLimit(newLimit);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const handleCopyCode = async (e, tag) => {
    e.stopPropagation();
    if (!tag?.tagCode) return;
    try {
      await navigator.clipboard.writeText(tag.tagCode);
      setCopiedId(tag._id || tag.tagCode);
      toast.success(`Copied ${tag.tagCode}`);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error('Failed to copy tag code');
    }
  };

  const handleAssign = async () => {
    if (!gift?._id || !activeTagCode) {
      toast.error('Please select or enter a Physical QR Tag code.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminQuotesService.assignGiftToTag(gift._id, {
        tagCode: activeTagCode,
      });
      const assignedCode = res?.data?.tagCode || activeTagCode;
      toast.success(`Gift assigned to tag ${assignedCode}!`);
      await fetchAvailableTags({ search: debouncedSearch, pageNum: page, pageSize: limit });
      if (onAssigned) onAssigned(res?.data);
      if (onClose) onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to assign gift to tag');
    } finally {
      setSubmitting(false);
    }
  };

  const { start, end, total } = getShowingRange(meta.page, meta.limit, meta.total, availableTags.length);
  const pageNumbers = buildPageNumbers(meta.page, meta.totalPage);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !submitting && onClose?.()}>
      <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-2xl max-h-[90vh] flex flex-col gap-0 bg-card border-border p-0 overflow-hidden">
        {/* Sticky Header */}
        <DialogHeader className="px-5 pt-5 pb-3.5 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground leading-snug">
            Assign Gift Message to Physical QR Tag
          </DialogTitle>
        </DialogHeader>

        {/* Scrollable Body */}
        {gift && (
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 min-w-0">
            {/* Gift message preview */}
            <div className="rounded-xl border border-border bg-muted/40 p-3 max-h-24 overflow-y-auto min-w-0">
              <p className="text-xs italic text-foreground whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                &ldquo;{gift.text}&rdquo;
              </p>
            </div>

            {/* Mode header + toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <label
                htmlFor={manualMode ? 'manual-qr-tag-input' : 'search-qr-tag-input'}
                className="text-xs font-medium text-foreground-secondary"
              >
                {manualMode ? (
                  <>
                    Physical QR Tag Code <span className="text-red-500">*</span>
                  </>
                ) : (
                  <>
                    Select Available QR Tag <span className="text-red-500">*</span>
                  </>
                )}
              </label>
              <button
                type="button"
                onClick={() => setManualMode((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer shrink-0"
              >
                {manualMode ? (
                  <>
                    <ListFilter className="h-3.5 w-3.5" />
                    Choose from available tags
                  </>
                ) : (
                  <>
                    <Keyboard className="h-3.5 w-3.5" />
                    Enter manually
                  </>
                )}
              </button>
            </div>

            {manualMode ? (
              <div className="space-y-1.5 min-w-0">
                <input
                  id="manual-qr-tag-input"
                  type="text"
                  value={manualTagCode}
                  onChange={(e) => setManualTagCode(e.target.value)}
                  placeholder="e.g. INSPIRE-XXXX or TAG-2026-0001"
                  className="w-full min-w-0 box-border h-9 rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <p className="text-[11px] leading-relaxed text-foreground-secondary">
                  Manual fallback: enter an exact unassigned QR tag code. Backend validation will verify availability.
                </p>
              </div>
            ) : (
              <div className="space-y-3 min-w-0">
                {/* Search + Page size + Refresh bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-secondary" />
                    <input
                      id="search-qr-tag-input"
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search by partial or full QR tag code..."
                      className="w-full min-w-0 box-border h-9 rounded-md border border-border bg-background pl-9 pr-8 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={handleClearSearch}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground-secondary hover:text-foreground cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      value={String(limit)}
                      onValueChange={(val) => handlePageSizeChange(Number(val))}
                    >
                      <SelectTrigger
                        aria-label="Tags per page"
                        className="h-9 min-w-[104px] rounded-md border-border bg-background text-xs text-foreground cursor-pointer"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end">
                        {PAGE_SIZE_OPTIONS.map((size) => (
                          <SelectItem key={size} value={String(size)} className="text-xs cursor-pointer">
                            {size} / page
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() =>
                        fetchAvailableTags({ search: debouncedSearch, pageNum: page, pageSize: limit })
                      }
                      disabled={loadingTags}
                      title="Refresh available tags"
                      className="h-9 w-9 shrink-0 cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loadingTags ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                </div>

                {/* Availability & showing count */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-secondary">
                  <span>
                    {loadingTags
                      ? 'Searching available QR tags...'
                      : total > 0
                        ? `Showing ${start}–${end} of ${total} available QR tag${total === 1 ? '' : 's'}`
                        : '0 available QR tags'}
                  </span>
                  {selectedTag && (
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className="text-foreground-secondary hover:text-foreground underline cursor-pointer"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                {/* Results list */}
                <div
                  role="listbox"
                  aria-label="Available QR tags"
                  className="rounded-lg border border-border bg-background max-h-64 overflow-y-auto divide-y divide-border min-w-0"
                >
                  {loadingTags && availableTags.length === 0 ? (
                    <div className="py-10 flex items-center justify-center gap-2 text-xs text-foreground-secondary">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading available QR tags...
                    </div>
                  ) : fetchError ? (
                    <div className="py-8 px-4 text-center space-y-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        {fetchError}
                      </div>
                      <div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            fetchAvailableTags({ search: debouncedSearch, pageNum: page, pageSize: limit })
                          }
                          className="cursor-pointer"
                        >
                          Retry
                        </Button>
                      </div>
                    </div>
                  ) : availableTags.length === 0 ? (
                    <div className="py-10 px-4 text-center space-y-1.5">
                      <p className="text-sm font-medium text-foreground">
                        {debouncedSearch
                          ? `No available QR tags match "${debouncedSearch}"`
                          : 'No available QR tags found'}
                      </p>
                      <p className="text-xs text-foreground-secondary">
                        {debouncedSearch
                          ? 'Try a different partial code, clear the search, or use manual entry.'
                          : 'Generate new QR tags or use manual entry if you have a tag code.'}
                      </p>
                      {debouncedSearch && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleClearSearch}
                          className="mt-1 cursor-pointer"
                        >
                          Clear Search
                        </Button>
                      )}
                    </div>
                  ) : (
                    availableTags.map((tag) => {
                      const key = tag._id || tag.tagCode;
                      const isSelected = selectedTag?.tagCode === tag.tagCode;
                      const isCopied = copiedId === key;
                      return (
                        <div
                          key={key}
                          role="option"
                          aria-selected={isSelected}
                          tabIndex={0}
                          onClick={() => setSelectedTag(tag)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedTag(tag);
                            }
                          }}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs transition-colors cursor-pointer min-w-0 ${
                            isSelected
                              ? 'bg-primary/10 text-foreground'
                              : 'hover:bg-muted/60 text-foreground'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-border'
                              }`}
                            >
                              {isSelected && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <span className="font-mono font-medium break-all">
                              {tag.tagCode}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                              Available
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyCode(e, tag)}
                              title={`Copy ${tag.tagCode}`}
                              aria-label={`Copy ${tag.tagCode}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-foreground-secondary hover:bg-muted hover:text-foreground cursor-pointer"
                            >
                              {isCopied ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Server-side Pagination Controls */}
                {meta.totalPage > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-foreground-secondary">
                      Page {meta.page} of {meta.totalPage}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={meta.page <= 1 || loadingTags}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="h-7 px-2 text-xs cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Prev
                      </Button>
                      {pageNumbers.map((p, idx) =>
                        p === '...' ? (
                          <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-foreground-secondary">
                            …
                          </span>
                        ) : (
                          <Button
                            key={p}
                            type="button"
                            size="sm"
                            variant={p === meta.page ? 'default' : 'outline'}
                            disabled={loadingTags}
                            onClick={() => setPage(p)}
                            className="h-7 min-w-[28px] px-2 text-xs cursor-pointer"
                          >
                            {p}
                          </Button>
                        )
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={meta.page >= meta.totalPage || loadingTags}
                        onClick={() => setPage((p) => Math.min(meta.totalPage, p + 1))}
                        className="h-7 px-2 text-xs cursor-pointer"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Selected tag confirmation banner */}
            {activeTagCode && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Tag className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="text-foreground-secondary shrink-0">Selected Tag:</span>
                  <span className="font-mono font-semibold text-foreground break-all">
                    {activeTagCode}
                  </span>
                </div>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-foreground-secondary">
              Assigns this specific gift message to the selected QR tag without overwriting any previously assigned gift on another tag.
            </p>
          </div>
        )}

        {/* Sticky Footer */}
        <DialogFooter className="px-5 py-3.5 border-t border-border bg-muted/20 shrink-0 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={submitting}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleAssign}
            disabled={submitting || !activeTagCode}
            className="gap-1.5 font-semibold cursor-pointer"
          >
            <Tag className="h-4 w-4" />
            {submitting ? 'Assigning...' : 'Assign to Tag'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
