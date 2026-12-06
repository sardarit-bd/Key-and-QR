'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Music,
  Upload,
  Search,
  Archive,
  RotateCcw,
  Trash2,
  Pencil,
  Check,
  X,
  Info,
  Loader2,
  AlertCircle,
  HardDrive,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import adminMusicService from '@/services/dashboard-service/admin-music.service';
import MusicAudioPreview, { formatDuration } from './MusicAudioPreview';
import { Button } from '@/components/ui/button';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXTENSIONS = ['.mp3', '.wav', '.aac', '.m4a', '.ogg', '.flac'];
const PAGE_LIMIT = 15;

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export default function AdminMusicLibraryPage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  // Filters & pagination
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [page, setPage] = useState(1);

  // Multi-file upload queue state
  const [uploadQueue, setUploadQueue] = useState([]);
  const [batchCategory, setBatchCategory] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');

  // Inline delete confirmation & usage details drawer state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [usageAssetId, setUsageAssetId] = useState(null);
  const [usagePage, setUsagePage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Main paginated list query
  const {
    data: listResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-music', { page, limit: PAGE_LIMIT, search: debouncedSearch, category: categoryFilter, status: statusFilter }],
    queryFn: () =>
      adminMusicService.getMusic({
        page,
        limit: PAGE_LIMIT,
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter,
      }),
    staleTime: 20_000,
  });

  // Lightweight overview counts (active + archived via existing GET /music meta.total)
  const { data: activeCountRes } = useQuery({
    queryKey: ['admin-music-count', 'active'],
    queryFn: () => adminMusicService.getMusic({ page: 1, limit: 1, status: 'active' }),
    staleTime: 30_000,
  });
  const { data: archivedCountRes } = useQuery({
    queryKey: ['admin-music-count', 'archived'],
    queryFn: () => adminMusicService.getMusic({ page: 1, limit: 1, status: 'archived' }),
    staleTime: 30_000,
  });

  // Live paginated "Used in Quotes" query for selected asset (GET /music/:id/usage)
  const {
    data: usageDetailRes,
    isLoading: isUsageLoading,
    isError: isUsageError,
  } = useQuery({
    queryKey: ['admin-music-usage', usageAssetId, usagePage],
    queryFn: () => adminMusicService.getMusicUsage(usageAssetId, { page: usagePage, limit: 10 }),
    enabled: Boolean(usageAssetId),
    staleTime: 10_000,
  });

  // Deduplicate tracks by MusicAsset._id so frontend never renders duplicate rows
  const tracks = useMemo(() => {
    const raw = listResponse?.data || [];
    const seen = new Set();
    return raw.filter((item) => {
      if (!item?._id || seen.has(item._id)) return false;
      seen.add(item._id);
      return true;
    });
  }, [listResponse?.data]);
  const meta = listResponse?.meta || { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 };

  const activeCount = activeCountRes?.meta?.total ?? 0;
  const archivedCount = archivedCountRes?.meta?.total ?? 0;
  const totalCount = activeCount + archivedCount;

  const pageStorageBytes = useMemo(
    () => tracks.reduce((sum, t) => sum + (Number(t.fileSize) || 0), 0),
    [tracks]
  );

  const availableCategories = useMemo(() => {
    const set = new Set();
    tracks.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tracks]);

  const invalidateMusicQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-music'] });
    queryClient.invalidateQueries({ queryKey: ['admin-music-count'] });
    if (usageAssetId) {
      queryClient.invalidateQueries({ queryKey: ['admin-music-usage', usageAssetId] });
    }
  };

  // Compute SHA-256 fingerprint in browser when Web Crypto is available (falls back to name+size+mtime)
  const computeFileFingerprint = async (file) => {
    try {
      if (typeof window !== 'undefined' && window.crypto?.subtle && typeof file.arrayBuffer === 'function') {
        const buf = await file.arrayBuffer();
        const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }
    } catch {
      // fallback below
    }
    return `${file.name}::${file.size}::${file.lastModified || 0}`;
  };

  // Multi-file selection handler with per-file validation and in-batch duplicate detection
  const handleFileSelect = async (e) => {
    const pickedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (pickedFiles.length === 0) return;

    setUploadSummary(null);

    const existingFingerprints = new Set(
      uploadQueue
        .filter((item) => item.status !== 'failed')
        .map((item) => item.fingerprint)
        .filter(Boolean)
    );

    const newEntries = [];
    for (const file of pickedFiles) {
      const queueId = `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const extValid = ALLOWED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
      const mimeValid = file.type.startsWith('audio/');

      if (!extValid || !mimeValid) {
        newEntries.push({
          queueId,
          file,
          title: file.name.replace(/\.[^/.]+$/, ''),
          size: file.size,
          fingerprint: null,
          status: 'failed',
          progress: 0,
          message: 'Unsupported format (allowed: MP3, WAV, AAC, M4A, OGG, FLAC).',
          retryable: false,
        });
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        newEntries.push({
          queueId,
          file,
          title: file.name.replace(/\.[^/.]+$/, ''),
          size: file.size,
          fingerprint: null,
          status: 'failed',
          progress: 0,
          message: `Exceeds 10 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
          retryable: false,
        });
        continue;
      }

      const fingerprint = await computeFileFingerprint(file);
      if (existingFingerprints.has(fingerprint)) {
        newEntries.push({
          queueId,
          file,
          title: file.name.replace(/\.[^/.]+$/, ''),
          size: file.size,
          fingerprint,
          status: 'duplicate',
          progress: 100,
          message: 'Duplicate file in selection — skipped.',
          retryable: false,
        });
        continue;
      }

      existingFingerprints.add(fingerprint);
      newEntries.push({
        queueId,
        file,
        title: file.name.replace(/\.[^/.]+$/, ''),
        size: file.size,
        fingerprint,
        status: 'queued',
        progress: 0,
        message: 'Ready to upload',
        retryable: true,
      });
    }

    setUploadQueue((prev) => [...prev, ...newEntries]);
  };

  const removeQueueItem = (queueId) => {
    if (isUploading) return;
    setUploadQueue((prev) => prev.filter((item) => item.queueId !== queueId));
  };

  const updateQueueItemTitle = (queueId, nextTitle) => {
    setUploadQueue((prev) =>
      prev.map((item) => (item.queueId === queueId ? { ...item, title: nextTitle } : item))
    );
  };

  const runQueueUpload = async (targetStatuses = ['queued']) => {
    if (isUploading) return;

    const itemsToProcess = uploadQueue.filter(
      (item) => targetStatuses.includes(item.status) && item.retryable !== false
    );
    if (itemsToProcess.length === 0) return;

    setIsUploading(true);
    setUploadSummary(null);

    let uploadedCount = 0;
    let duplicateCount = uploadQueue.filter((i) => i.status === 'duplicate').length;
    let failedCount = uploadQueue.filter((i) => i.status === 'failed' && !targetStatuses.includes('failed')).length;

    for (const item of itemsToProcess) {
      setUploadQueue((prev) =>
        prev.map((q) =>
          q.queueId === item.queueId
            ? { ...q, status: 'uploading', progress: 0, message: 'Uploading...' }
            : q
        )
      );

      try {
        const res = await adminMusicService.uploadMusic({
          file: item.file,
          title: item.title,
          category: batchCategory,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadQueue((prev) =>
                prev.map((q) => (q.queueId === item.queueId ? { ...q, progress: pct } : q))
              );
            }
          },
        });

        const isDuplicate = Boolean(res?.data?.duplicate);
        const assetId = res?.data?.asset?._id || null;

        if (isDuplicate) {
          duplicateCount += 1;
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.queueId === item.queueId
                ? {
                    ...q,
                    status: 'duplicate',
                    progress: 100,
                    assetId,
                    message: 'Already exists in Music Library.',
                  }
                : q
            )
          );
        } else {
          uploadedCount += 1;
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.queueId === item.queueId
                ? {
                    ...q,
                    status: 'uploaded',
                    progress: 100,
                    assetId,
                    message: 'Uploaded successfully.',
                  }
                : q
            )
          );
        }
      } catch (err) {
        failedCount += 1;
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          'Upload failed. Please retry.';
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.queueId === item.queueId
              ? { ...q, status: 'failed', progress: 0, message: msg, retryable: true }
              : q
          )
        );
      }
    }

    setIsUploading(false);
    setUploadSummary({
      uploaded: uploadedCount,
      duplicates: duplicateCount,
      failed: failedCount,
    });

    if (uploadedCount > 0) {
      toast.success(`Uploaded ${uploadedCount} audio ${uploadedCount === 1 ? 'track' : 'tracks'} to Music Library.`);
    } else if (duplicateCount > 0 && failedCount === 0) {
      toast('Selected audio file(s) already exist in Music Library.', { icon: 'ℹ️' });
    } else if (failedCount > 0) {
      toast.error(`${failedCount} ${failedCount === 1 ? 'file' : 'files'} failed to upload.`);
    }

    invalidateMusicQueries();
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    await runQueueUpload(['queued']);
  };

  const handleRetryFailed = async () => {
    await runQueueUpload(['failed']);
  };

  const queuedCount = uploadQueue.filter((i) => i.status === 'queued').length;
  const retryableFailedCount = uploadQueue.filter((i) => i.status === 'failed' && i.retryable !== false).length;

  // Update metadata mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, title, category }) => adminMusicService.updateMusic(id, { title, category }),
    onSuccess: () => {
      toast.success('Music details updated.');
      setEditingId(null);
      invalidateMusicQueries();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to update music metadata.');
    },
  });

  // Archive / restore mutation
  const archiveMutation = useMutation({
    mutationFn: ({ id, archived }) => adminMusicService.toggleArchiveMusic(id, archived),
    onSuccess: (res) => {
      const nextStatus = res?.data?.status;
      toast.success(
        nextStatus === 'archived'
          ? 'Track archived. Existing quotes using it will continue playing.'
          : 'Track restored to the active library.'
      );
      invalidateMusicQueries();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to update archive status.');
    },
  });

  // Safe delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => adminMusicService.deleteMusic(id),
    onSuccess: () => {
      toast.success('Unused music track permanently deleted.');
      setConfirmDeleteId(null);
      if (usageAssetId === confirmDeleteId) setUsageAssetId(null);
      invalidateMusicQueries();
    },
    onError: (err) => {
      const status = err?.response?.status;
      const msg = err?.response?.data?.message;
      if (status === 409) {
        toast.error(msg || 'This track is referenced by existing quotes and cannot be deleted. Archive it instead.', {
          duration: 6000,
        });
      } else {
        toast.error(msg || 'Failed to delete music track.');
      }
      setConfirmDeleteId(null);
    },
  });

  const startEdit = (track) => {
    setEditingId(track._id);
    setEditTitle(track.title || '');
    setEditCategory(track.category || '');
  };

  const handleSaveEdit = (id) => {
    if (!editTitle.trim()) {
      toast.error('Title cannot be empty.');
      return;
    }
    updateMutation.mutate({ id, title: editTitle.trim(), category: editCategory.trim() });
  };

  const usageDetail = usageDetailRes?.data || null;
  const usageMeta = usageDetailRes?.meta || { page: 1, total: 0, totalPages: 1 };
  const usageQuotes = usageDetail?.quotes || [];

  const openUsageDetails = (assetId) => {
    setUsageAssetId(assetId);
    setUsagePage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Music size={18} />
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Music Library
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-foreground-secondary mt-1">
            Upload, organize, preview, and reuse centralized audio tracks across Visual Quotes.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="self-start sm:self-auto rounded-xl border-border bg-card text-xs font-medium cursor-pointer"
        >
          <RefreshCw size={13} className="mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[11px] font-medium text-foreground-tertiary uppercase tracking-wider">
            Total Tracks
          </p>
          <p className="text-2xl font-bold text-foreground mt-1">{totalCount}</p>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[11px] font-medium text-foreground-tertiary uppercase tracking-wider">
            Active Library
          </p>
          <p className="text-2xl font-bold text-emerald-500 mt-1">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[11px] font-medium text-foreground-tertiary uppercase tracking-wider">
            Archived
          </p>
          <p className="text-2xl font-bold text-amber-500 mt-1">{archivedCount}</p>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[11px] font-medium text-foreground-tertiary uppercase tracking-wider flex items-center gap-1">
            <HardDrive size={12} />
            Page Storage
          </p>
          <p className="text-2xl font-bold text-foreground mt-1">{formatBytes(pageStorageBytes)}</p>
        </div>
      </div>

      {/* Multi-File Audio Upload Card (supports 1 or many files in one queue) */}
      <form
        onSubmit={handleUploadSubmit}
        className="rounded-2xl border border-border/70 bg-card p-5 space-y-4 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
              <Upload size={16} className="text-primary" />
              Upload Audio Tracks
            </h2>
            <p className="text-xs text-foreground-tertiary mt-0.5">
              Select one or multiple audio files (MP3, WAV, AAC, M4A, OGG, FLAC &middot; Max 10 MB each) &middot; Automatic SHA-256 duplicate protection.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="audio/*,.mp3,.wav,.aac,.m4a,.ogg,.flac"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl cursor-pointer self-start sm:self-auto"
          >
            <Upload size={14} className="mr-1.5" />
            {uploadQueue.length > 0 ? 'Add More Audio Files' : 'Select Audio Files'}
          </Button>
        </div>

        {uploadQueue.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-border/50">
            {/* Optional shared category + batch actions */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="sm:max-w-xs w-full">
                <label className="block text-[11px] font-medium text-foreground-tertiary mb-1">
                  Category for batch (optional)
                </label>
                <input
                  type="text"
                  value={batchCategory}
                  onChange={(e) => setBatchCategory(e.target.value)}
                  placeholder="e.g. ambient, piano, faith"
                  disabled={isUploading}
                  className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {queuedCount > 0 && (
                  <Button
                    type="submit"
                    disabled={isUploading}
                    className="h-9 px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold cursor-pointer"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 size={14} className="mr-1.5 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      `Upload ${queuedCount} ${queuedCount === 1 ? 'File' : 'Files'}`
                    )}
                  </Button>
                )}

                {retryableFailedCount > 0 && !isUploading && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRetryFailed}
                    className="h-9 px-3 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw size={13} className="mr-1.5" />
                    Retry Failed ({retryableFailedCount})
                  </Button>
                )}

                {!isUploading && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setUploadQueue([]);
                      setUploadSummary(null);
                    }}
                    className="h-9 px-3 rounded-xl text-xs cursor-pointer"
                  >
                    Clear Queue
                  </Button>
                )}
              </div>
            </div>

            {/* Individual File Queue */}
            <div className="divide-y divide-border/50 rounded-xl border border-border/60 bg-background/50 overflow-hidden">
              {uploadQueue.map((item) => (
                <div
                  key={item.queueId}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      {item.status === 'queued' ? (
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => updateQueueItemTitle(item.queueId, e.target.value)}
                          disabled={isUploading}
                          aria-label="Track title"
                          className="h-7 px-2 rounded-lg border border-border bg-card text-xs font-medium text-foreground w-full max-w-[260px]"
                        />
                      ) : (
                        <span className="font-semibold text-foreground truncate">{item.title}</span>
                      )}
                      <span className="text-[11px] text-foreground-tertiary shrink-0">
                        {formatBytes(item.size)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.status === 'uploaded'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : item.status === 'duplicate'
                              ? 'bg-amber-500/15 text-amber-500'
                              : item.status === 'failed'
                                ? 'bg-destructive/15 text-destructive'
                                : item.status === 'uploading'
                                  ? 'bg-primary/15 text-primary'
                                  : 'bg-muted text-foreground-secondary'
                        }`}
                      >
                        {item.status === 'uploaded'
                          ? 'Uploaded'
                          : item.status === 'duplicate'
                            ? 'Already Exists'
                            : item.status === 'failed'
                              ? 'Failed'
                              : item.status === 'uploading'
                                ? `Uploading ${item.progress}%`
                                : 'Queued'}
                      </span>
                      <span className="text-[11px] text-foreground-tertiary truncate">
                        {item.message}
                      </span>
                    </div>

                    {item.status === 'uploading' && (
                      <div className="w-full max-w-xs h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-150"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {!isUploading && (
                    <button
                      type="button"
                      onClick={() => removeQueueItem(item.queueId)}
                      aria-label={`Remove ${item.title} from queue`}
                      className="self-end sm:self-center p-1.5 rounded-lg text-foreground-tertiary hover:text-foreground hover:bg-muted cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Final Batch Summary */}
            {uploadSummary && !isUploading && (
              <div className="rounded-xl border border-border/60 bg-muted/40 px-3.5 py-2.5 flex flex-wrap items-center gap-4 text-xs">
                <span className="font-semibold text-foreground">Upload Summary:</span>
                <span className="text-emerald-500 font-medium">
                  {uploadSummary.uploaded} newly uploaded
                </span>
                <span className="text-amber-500 font-medium">
                  {uploadSummary.duplicates} already existed
                </span>
                <span className="text-destructive font-medium">
                  {uploadSummary.failed} failed
                </span>
              </div>
            )}
          </div>
        )}
      </form>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-tertiary" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search music by title or category..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-border bg-card text-sm text-foreground placeholder:text-foreground-tertiary focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="h-10 px-3 rounded-xl border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:border-primary"
          >
            <option value="all">All Categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            {[
              { id: 'active', label: 'Active' },
              { id: 'archived', label: 'Archived' },
              { id: 'all', label: 'All' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground-secondary hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live "Used in Quotes" Panel (GET /api/v1/music/:id/usage) */}
      {usageAssetId && (
        <div className="rounded-2xl border border-primary/30 bg-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <p className="font-semibold text-sm text-foreground flex items-center gap-2">
                <Info size={15} className="text-primary" />
                Used in Quotes: {usageDetail?.asset?.title || 'Loading...'}
              </p>
              {usageDetail?.asset && (
                <p className="text-xs text-foreground-secondary">
                  Referenced by <strong className="text-foreground">{usageMeta.total}</strong>{' '}
                  {usageMeta.total === 1 ? 'quote' : 'quotes'} &middot; Status:{' '}
                  <strong className="capitalize">{usageDetail.asset.status}</strong>
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUsageAssetId(null)}
              className="self-start sm:self-auto rounded-xl text-xs cursor-pointer"
            >
              Close
            </Button>
          </div>

          {isUsageLoading ? (
            <div className="flex items-center gap-2 text-xs text-foreground-secondary py-2">
              <Loader2 size={14} className="animate-spin" />
              Loading referencing quotes...
            </div>
          ) : isUsageError ? (
            <div className="text-xs text-destructive">Failed to load usage details for this track.</div>
          ) : usageQuotes.length === 0 ? (
            <p className="text-xs text-foreground-tertiary">
              This track is not currently referenced by any quotes. You can safely delete or archive it.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="divide-y divide-border/50 rounded-xl border border-border/60 bg-background/50 overflow-hidden">
                {usageQuotes.map((q) => (
                  <div
                    key={q._id}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">&ldquo;{q.label}&rdquo;</p>
                      <p className="text-[11px] text-foreground-tertiary">
                        {q.category || 'Uncategorized'} &middot; {q.isActive ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                    <Link
                      href={`/dashboard/admin/quotes/${q._id}/edit-visual`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-medium text-[11px] shrink-0 self-start sm:self-center"
                    >
                      <span>Edit Quote</span>
                      <ExternalLink size={11} />
                    </Link>
                  </div>
                ))}
              </div>

              {usageMeta.totalPages > 1 && (
                <div className="flex items-center justify-between pt-1 text-xs text-foreground-tertiary">
                  <span>
                    Page {usageMeta.page} of {usageMeta.totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={usageMeta.page <= 1}
                      onClick={() => setUsagePage((p) => Math.max(1, p - 1))}
                      className="h-7 px-2 rounded-lg text-[11px] cursor-pointer"
                    >
                      Prev
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={usageMeta.page >= usageMeta.totalPages}
                      onClick={() => setUsagePage((p) => Math.min(usageMeta.totalPages, p + 1))}
                      className="h-7 px-2 rounded-lg text-[11px] cursor-pointer"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-amber-500">
                Tracks referenced by quotes cannot be permanently deleted. Archive to hide from new quotes while preserving existing playback.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 bg-muted rounded-xl" />
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-8 text-center space-y-3">
          <AlertCircle size={28} className="mx-auto text-destructive" />
          <p className="text-sm font-semibold text-destructive">Failed to load Music Library</p>
          <p className="text-xs text-foreground-secondary">
            {error?.response?.data?.message || error?.message || 'Unable to fetch music assets.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="rounded-xl cursor-pointer">
            Try Again
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && tracks.length === 0 && (
        <div className="rounded-2xl border border-border/60 bg-card p-12 text-center space-y-2">
          <Music size={34} className="mx-auto text-foreground-tertiary opacity-60" />
          <h3 className="text-base font-semibold text-foreground">No music tracks found</h3>
          <p className="text-xs text-foreground-secondary max-w-md mx-auto">
            {debouncedSearch || categoryFilter !== 'all'
              ? 'Try clearing your search or filters.'
              : statusFilter === 'archived'
                ? 'There are no archived music tracks.'
                : 'Upload your first audio file above to build the centralized Music Library.'}
          </p>
        </div>
      )}

      {/* Desktop Table */}
      {!isLoading && !isError && tracks.length > 0 && (
        <>
          <div className="hidden lg:block rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-foreground-tertiary">
                    <th className="py-3.5 px-4">Track</th>
                    <th className="py-3.5 px-4">Preview</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Size / Date</th>
                    <th className="py-3.5 px-4">Usage</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50 text-xs">
                  {tracks.map((track) => {
                    const isEditing = editingId === track._id;
                    const isConfirmingDelete = confirmDeleteId === track._id;
                    const isUsed = (track.usageCount || 0) > 0;

                    return (
                      <tr key={track._id} className="hover:bg-muted/25 transition-colors">
                        <td className="py-3.5 px-4 max-w-[220px]">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full h-8 px-2.5 rounded-lg border border-border bg-background text-xs text-foreground"
                            />
                          ) : (
                            <div>
                              <p className="font-semibold text-foreground truncate">{track.title}</p>
                              <p className="text-[11px] text-foreground-tertiary truncate">
                                {track.originalName} &middot; {formatDuration(track.durationSec)}
                              </p>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <MusicAudioPreview url={track.url} durationSec={track.durationSec} />
                        </td>

                        <td className="py-3.5 px-4">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              placeholder="Category"
                              className="w-32 h-8 px-2.5 rounded-lg border border-border bg-background text-xs text-foreground"
                            />
                          ) : (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full bg-muted text-foreground-secondary text-[11px] font-medium">
                              {track.category || 'Uncategorized'}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-foreground-secondary">
                          <div>{formatBytes(track.fileSize)}</div>
                          <div className="text-[11px] text-foreground-tertiary">{formatDate(track.createdAt)}</div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openUsageDetails(track._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 text-[11px] font-semibold cursor-pointer"
                            title="View quotes using this track"
                          >
                            <Info size={12} />
                            Used in {track.usageCount || 0} {track.usageCount === 1 ? 'quote' : 'quotes'}
                          </button>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              track.status === 'active'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-amber-500/15 text-amber-500'
                            }`}
                          >
                            {track.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(track._id)}
                                disabled={updateMutation.isPending}
                                className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 cursor-pointer"
                                title="Save"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1.5 rounded-lg bg-muted text-foreground-secondary hover:text-foreground cursor-pointer"
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => deleteMutation.mutate(track._id)}
                                disabled={deleteMutation.isPending}
                                className="px-2.5 py-1 rounded-lg bg-destructive text-destructive-foreground text-[11px] font-semibold cursor-pointer"
                              >
                                {deleteMutation.isPending ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg border border-border text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(track)}
                                className="p-1.5 rounded-lg text-foreground-secondary hover:text-foreground hover:bg-muted cursor-pointer"
                                title="Edit title & category"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  archiveMutation.mutate({
                                    id: track._id,
                                    archived: track.status !== 'archived',
                                  })
                                }
                                disabled={archiveMutation.isPending}
                                className="p-1.5 rounded-lg text-foreground-secondary hover:text-amber-500 hover:bg-amber-500/10 cursor-pointer"
                                title={track.status === 'archived' ? 'Restore to active' : 'Archive track'}
                              >
                                {track.status === 'archived' ? <RotateCcw size={14} /> : <Archive size={14} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(track._id)}
                                disabled={isUsed}
                                className="p-1.5 rounded-lg text-foreground-secondary hover:text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                                title={
                                  isUsed
                                    ? 'In use by quotes — archive instead'
                                    : 'Delete unused track'
                                }
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden space-y-3">
            {tracks.map((track) => {
              const isEditing = editingId === track._id;
              const isConfirmingDelete = confirmDeleteId === track._id;
              const isUsed = (track.usageCount || 0) > 0;

              return (
                <div key={track._id} className="rounded-2xl border border-border/60 bg-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground"
                          />
                          <input
                            type="text"
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            placeholder="Category"
                            className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="font-semibold text-sm text-foreground truncate">{track.title}</p>
                          <p className="text-[11px] text-foreground-tertiary truncate">
                            {track.category || 'Uncategorized'} &middot; {formatBytes(track.fileSize)} &middot; {formatDate(track.createdAt)}
                          </p>
                        </>
                      )}
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                        track.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {track.status}
                    </span>
                  </div>

                  <MusicAudioPreview url={track.url} durationSec={track.durationSec} />

                  <div className="flex items-center justify-between pt-2 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => openUsageDetails(track._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold cursor-pointer"
                    >
                      <Info size={12} />
                      Used in {track.usageCount || 0} {track.usageCount === 1 ? 'quote' : 'quotes'}
                    </button>

                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <Button size="sm" onClick={() => handleSaveEdit(track._id)} className="h-8 rounded-lg text-xs cursor-pointer">
                          Save
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="h-8 rounded-lg text-xs cursor-pointer">
                          Cancel
                        </Button>
                      </div>
                    ) : isConfirmingDelete ? (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteMutation.mutate(track._id)}
                          disabled={deleteMutation.isPending}
                          className="h-8 rounded-lg text-xs cursor-pointer"
                        >
                          Confirm Delete
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setConfirmDeleteId(null)} className="h-8 rounded-lg text-xs cursor-pointer">
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(track)}
                          className="p-2 rounded-lg text-foreground-secondary hover:bg-muted cursor-pointer"
                          aria-label="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            archiveMutation.mutate({ id: track._id, archived: track.status !== 'archived' })
                          }
                          className="p-2 rounded-lg text-foreground-secondary hover:text-amber-500 cursor-pointer"
                          aria-label={track.status === 'archived' ? 'Restore' : 'Archive'}
                        >
                          {track.status === 'archived' ? <RotateCcw size={15} /> : <Archive size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(track._id)}
                          disabled={isUsed}
                          className="p-2 rounded-lg text-foreground-secondary hover:text-destructive cursor-pointer disabled:opacity-35"
                          aria-label="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Server-Side Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-foreground-tertiary">
                Page <strong className="text-foreground">{meta.page}</strong> of{' '}
                <strong className="text-foreground">{meta.totalPages}</strong> ({meta.total} tracks)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  <ChevronLeft size={14} className="mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Next
                  <ChevronRight size={14} className="ml-1" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
