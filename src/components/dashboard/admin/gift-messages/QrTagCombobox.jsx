'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { adminQuotesService } from '@/services/dashboard-service/admin-quotes.service';
import {
  DEFAULT_PAGE_SIZE,
  getShowingRange,
  normalizeTagSearch,
  parseAvailableTagsResponse,
} from './qrTagSelector.utils';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * Reusable custom QR Tag Combobox built on Radix Popover (zero native <select>).
 * Supports server-side search, server-side pagination, keyboard navigation,
 * availability badges, one-click copy, duplicate prevention, and cross-page persistence.
 */
export default function QrTagCombobox({
  value = '',
  selectedLabel = '',
  onSelect,
  disabledTagIds = new Set(),
  pageSize = DEFAULT_PAGE_SIZE,
  placeholder = 'Select available QR Tag...',
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [availableTags, setAvailableTags] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: pageSize, total: 0, totalPage: 1 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const requestIdRef = useRef(0);
  const searchInputRef = useRef(null);
  const listRef = useRef(null);

  const fetchTags = useCallback(
    async ({ search = '', pageNum = 1, limitVal = pageSize } = {}) => {
      const reqId = ++requestIdRef.current;
      setLoading(true);
      setFetchError('');
      try {
        const res = await adminQuotesService.getAvailableTags({
          search: normalizeTagSearch(search),
          page: pageNum,
          limit: limitVal,
        });
        if (reqId !== requestIdRef.current) return;
        const parsed = parseAvailableTagsResponse(res, pageNum, limitVal);
        setAvailableTags(parsed.items);
        setMeta(parsed.meta);
        setHighlightedIndex(0);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        setFetchError(err?.response?.data?.message || 'Failed to load available QR tags');
        setAvailableTags([]);
        setMeta({ page: pageNum, limit: limitVal, total: 0, totalPage: 1 });
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [pageSize]
  );

  // Reset page when pageSize prop changes
  useEffect(() => {
    setPage(1);
  }, [pageSize]);

  // Auto-focus search input when popover opens
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);
    return () => clearTimeout(timer);
  }, [open]);

  // Debounce search input and reset to page 1
  useEffect(() => {
    if (!open) return;
    const normalized = normalizeTagSearch(searchInput);
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== normalized) setPage(1);
        return normalized;
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [open, searchInput]);

  // Fetch when open, search, page, or pageSize changes
  useEffect(() => {
    if (!open) return;
    fetchTags({ search: debouncedSearch, pageNum: page, limitVal: pageSize });
  }, [open, debouncedSearch, page, pageSize, fetchTags]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-option-index="${highlightedIndex}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIndex]);

  const handleCopy = async (e, tag) => {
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

  const handleChoose = (tag) => {
    const isTaken = disabledTagIds.has(tag._id) && value !== tag._id;
    if (isTaken) return;
    onSelect?.(tag);
    setOpen(false);
  };

  const handleClearSelection = (e) => {
    e.stopPropagation();
    onSelect?.(null);
  };

  const handleKeyDown = (e) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (availableTags.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % availableTags.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (availableTags.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + availableTags.length) % availableTags.length);
      }
    } else if (e.key === 'Enter') {
      if (availableTags[highlightedIndex]) {
        e.preventDefault();
        handleChoose(availableTags[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  const { start, end, total } = getShowingRange(
    meta.page,
    meta.limit,
    meta.total,
    availableTags.length
  );

  const displayLabel =
    selectedLabel || availableTags.find((t) => t._id === value)?.tagCode || '';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          className={`flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 text-xs font-mono text-foreground transition-colors hover:bg-muted/40 focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer min-w-0 ${className}`}
        >
          <span className={`truncate ${displayLabel ? 'text-foreground font-medium' : 'text-foreground-secondary font-sans'}`}>
            {displayLabel || placeholder}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {value && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear selected tag"
                onClick={handleClearSelection}
                className="rounded p-0.5 text-foreground-secondary hover:bg-muted hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </span>
            )}
            <ChevronDown className="h-3.5 w-3.5 text-foreground-secondary" />
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={6}
        onKeyDown={handleKeyDown}
        className="w-[min(calc(100vw-2rem),360px)] p-0 bg-popover border border-border shadow-lg rounded-xl overflow-hidden"
      >
        {/* Search bar */}
        <div className="p-2.5 border-b border-border flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-secondary" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search partial or full tag code..."
              className="w-full min-w-0 box-border h-8 rounded-md border border-border bg-background pl-8 pr-7 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={loading}
            onClick={() => fetchTags({ search: debouncedSearch, pageNum: page, limitVal: pageSize })}
            title="Refresh available tags"
            className="h-8 w-8 shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        {/* Availability count */}
        <div className="px-3 py-1.5 bg-muted/30 border-b border-border flex items-center justify-between text-[11px] text-foreground-secondary">
          <span>
            {loading
              ? 'Searching available tags...'
              : total > 0
                ? `Showing ${start}–${end} of ${total} available`
                : '0 available QR tags'}
          </span>
        </div>

        {/* Options list */}
        <div
          ref={listRef}
          role="listbox"
          aria-label="Available QR tags"
          className="max-h-56 overflow-y-auto divide-y divide-border"
        >
          {loading && availableTags.length === 0 ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-foreground-secondary">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading tags...
            </div>
          ) : fetchError ? (
            <div className="py-6 px-3 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5" />
                {fetchError}
              </div>
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fetchTags({ search: debouncedSearch, pageNum: page, limitVal: pageSize })}
                  className="h-7 text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            </div>
          ) : availableTags.length === 0 ? (
            <div className="py-6 px-3 text-center space-y-1">
              <p className="text-xs font-medium text-foreground">
                {debouncedSearch
                  ? `No tags match "${debouncedSearch}"`
                  : 'No available QR tags found'}
              </p>
              {debouncedSearch && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedSearch('');
                    setPage(1);
                  }}
                  className="h-7 text-xs mt-1 cursor-pointer"
                >
                  Clear Search
                </Button>
              )}
            </div>
          ) : (
            availableTags.map((tag, idx) => {
              const key = tag._id || tag.tagCode;
              const isSelected = value === tag._id;
              const isTakenByOther = disabledTagIds.has(tag._id) && !isSelected;
              const isHighlighted = idx === highlightedIndex;
              const isCopied = copiedId === key;

              return (
                <div
                  key={key}
                  data-option-index={idx}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={isTakenByOther}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => handleChoose(tag)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors min-w-0 ${
                    isTakenByOther
                      ? 'opacity-50 cursor-not-allowed bg-muted/20'
                      : isSelected
                        ? 'bg-primary/10 text-foreground cursor-pointer'
                        : isHighlighted
                          ? 'bg-muted/70 text-foreground cursor-pointer'
                          : 'hover:bg-muted/50 text-foreground cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border'
                      }`}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span className="font-mono font-medium truncate">
                      {tag.tagCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isTakenByOther ? (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground-secondary">
                        Selected
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                        Available
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleCopy(e, tag)}
                      title={`Copy ${tag.tagCode}`}
                      aria-label={`Copy ${tag.tagCode}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-foreground-secondary hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination footer */}
        {meta.totalPage > 1 && (
          <div className="px-2.5 py-2 border-t border-border bg-muted/20 flex items-center justify-between gap-2 text-[11px] text-foreground-secondary">
            <span>
              Page {meta.page} / {meta.totalPage}
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={meta.page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-6 px-2 text-[11px] cursor-pointer"
              >
                <ChevronLeft className="h-3 w-3" />
                Prev
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={meta.page >= meta.totalPage || loading}
                onClick={() => setPage((p) => Math.min(meta.totalPage, p + 1))}
                className="h-6 px-2 text-[11px] cursor-pointer"
              >
                Next
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
