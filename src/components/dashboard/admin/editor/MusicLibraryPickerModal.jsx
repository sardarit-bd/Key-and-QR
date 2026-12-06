'use client';

import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Music,
  Search,
  Check,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import adminMusicService from '@/services/dashboard-service/admin-music.service';
import MusicAudioPreview, { formatDuration } from '@/components/dashboard/admin/music/MusicAudioPreview';
import { stopAllAudio } from '@/lib/audioCoordinator';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

const PICKER_LIMIT = 10;

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MusicLibraryPickerModal({
  open,
  onOpenChange,
  selectedMusicAssetId = null,
  designLabel = 'Desktop',
  onSelect,
}) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (!open) {
      stopAllAudio();
    }
  }, [open]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['editor-music-picker', { page, search: debouncedSearch, category: categoryFilter }],
    queryFn: () =>
      adminMusicService.getMusic({
        page,
        limit: PICKER_LIMIT,
        search: debouncedSearch,
        category: categoryFilter,
        status: 'active', // Archived assets must never appear as selectable for new assignments
      }),
    enabled: open,
    staleTime: 20_000,
  });

  const tracks = useMemo(() => {
    const raw = data?.data || [];
    const seen = new Set();
    return raw.filter((item) => {
      if (!item?._id || seen.has(item._id)) return false;
      seen.add(item._id);
      return true;
    });
  }, [data?.data]);

  const meta = data?.meta || { page: 1, total: 0, totalPages: 1 };

  const categories = useMemo(() => {
    const set = new Set();
    tracks.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tracks]);

  const handleChoose = (asset) => {
    stopAllAudio();
    onSelect?.(asset);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden bg-card border-border">
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/60 shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Music size={17} className="text-primary" />
            Choose from Music Library ({designLabel})
          </DialogTitle>
          <DialogDescription className="text-xs text-foreground-secondary">
            Select an active audio track to attach to this {designLabel.toLowerCase()} layout. Existing autoplay, loop, and volume settings will be preserved.
          </DialogDescription>
        </DialogHeader>

        {/* Search & Category Filter */}
        <div className="px-5 py-3 border-b border-border/50 flex flex-col sm:flex-row gap-2 shrink-0 bg-muted/20">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-tertiary" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tracks by title or category..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-foreground-tertiary focus:outline-none focus:border-primary"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter music by category"
            className="h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:border-primary"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Track List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5 min-h-[260px]">
          {isLoading && (
            <div className="flex items-center justify-center py-12 text-xs text-foreground-secondary gap-2">
              <Loader2 size={16} className="animate-spin text-primary" />
              Loading Music Library...
            </div>
          )}

          {!isLoading && isError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center space-y-2">
              <AlertCircle size={22} className="mx-auto text-destructive" />
              <p className="text-xs font-medium text-destructive">Failed to load Music Library.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="rounded-lg text-xs cursor-pointer">
                Retry
              </Button>
            </div>
          )}

          {!isLoading && !isError && tracks.length === 0 && (
            <div className="rounded-xl border border-border/60 bg-muted/20 p-8 text-center space-y-1.5">
              <Music size={26} className="mx-auto text-foreground-tertiary opacity-60" />
              <p className="text-sm font-medium text-foreground">No active tracks found</p>
              <p className="text-xs text-foreground-secondary">
                {debouncedSearch || categoryFilter !== 'all'
                  ? 'Try adjusting your search or category filter.'
                  : 'Upload audio tracks in Admin → Music Library or use Upload New Audio below.'}
              </p>
            </div>
          )}

          {!isLoading && !isError && tracks.map((asset) => {
            const isSelected = Boolean(
              selectedMusicAssetId && String(selectedMusicAssetId) === String(asset._id)
            );
            return (
              <div
                key={asset._id}
                className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border/60 bg-background/60 hover:border-border'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-foreground truncate">{asset.title}</p>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold shrink-0">
                        <Check size={10} />
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-foreground-tertiary truncate">
                    {asset.category || 'Uncategorized'} &middot; {formatDuration(asset.durationSec)} &middot; {formatBytes(asset.fileSize)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <MusicAudioPreview url={asset.url} durationSec={asset.durationSec} />
                  <Button
                    type="button"
                    size="sm"
                    variant={isSelected ? 'outline' : 'default'}
                    onClick={() => handleChoose(asset)}
                    className="h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                  >
                    {isSelected ? 'Keep' : 'Select'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3 border-t border-border/60 flex items-center justify-between text-xs shrink-0 bg-muted/20">
          <span className="text-foreground-tertiary">
            {meta.total > 0 ? `Page ${meta.page} of ${meta.totalPages} (${meta.total} active tracks)` : '0 active tracks'}
          </span>
          <div className="flex items-center gap-2">
            {meta.totalPages > 1 && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2.5 rounded-lg text-xs cursor-pointer"
                >
                  <ChevronLeft size={13} />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="h-8 px-2.5 rounded-lg text-xs cursor-pointer"
                >
                  <ChevronRight size={13} />
                </Button>
              </>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 px-3 rounded-lg text-xs cursor-pointer"
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
