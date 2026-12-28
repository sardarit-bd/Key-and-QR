'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Music,
  Upload,
  CloudUpload,
  ChevronDown,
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
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import adminMusicService from '@/services/dashboard-service/admin-music.service';
import MusicTrackRow from '@/components/admin/music-library/MusicTrackRow';
import { Button } from '@/components/ui/button';
import Pagination from '@/components/ui/Pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import ConfirmDialog from '@/components/dashboard/admin/shared/ConfirmDialog';

const WAVEFORM_BARS = [28, 48, 72, 38, 60, 88, 52, 96, 68, 82, 42, 64, 34, 56, 26];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXTENSIONS = ['.mp3', '.wav', '.aac', '.m4a', '.ogg', '.flac'];
const DEFAULT_PAGE_LIMIT = 15;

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
  const [limit, setLimit] = useState(DEFAULT_PAGE_LIMIT);

  // Multi-file upload queue state
  const [uploadQueue, setUploadQueue] = useState([]);
  const [batchCategory, setBatchCategory] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);

  // Modal edit & delete confirmation state
  const [editingTrack, setEditingTrack] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [deleteTargetTrack, setDeleteTargetTrack] = useState(null);
  const [usageAssetId, setUsageAssetId] = useState(null);
  const [usagePage, setUsagePage] = useState(1);
  const autoClearTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (autoClearTimerRef.current) clearTimeout(autoClearTimerRef.current);
    };
  }, []);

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
    queryKey: ['admin-music', { page, limit, search: debouncedSearch, category: categoryFilter, status: statusFilter }],
    queryFn: () =>
      adminMusicService.getMusic({
        page,
        limit,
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
  const meta = listResponse?.meta || { page: 1, limit, total: 0, totalPages: 1 };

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
    }
    if (duplicateCount > 0) {
      toast(
        `${duplicateCount} ${duplicateCount === 1 ? 'file already exists' : 'files already exist'} in Music Library.`,
        { icon: 'ℹ️' }
      );
    }
    if (failedCount > 0) {
      toast.error(`${failedCount} ${failedCount === 1 ? 'file' : 'files'} failed to upload.`);
    }

    // Automatically clear completed & duplicate entries from active queue while preserving queued/failed items
    if (autoClearTimerRef.current) clearTimeout(autoClearTimerRef.current);
    autoClearTimerRef.current = setTimeout(() => {
      setUploadQueue((prev) =>
        prev.filter((item) => item.status === 'queued' || item.status === 'failed' || item.status === 'uploading')
      );
    }, 1800);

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
      toast.success('Music track updated.');
      setEditingTrack(null);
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
    onSuccess: (_res, deletedId) => {
      toast.success('Unused music track permanently deleted.');
      setDeleteTargetTrack(null);
      if (usageAssetId === deletedId) setUsageAssetId(null);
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
      setDeleteTargetTrack(null);
    },
  });

  const startEdit = (track) => {
    setEditingTrack(track);
    setEditTitle(track.title || '');
    setEditCategory(track.category || '');
  };

  const handleSaveEdit = (e) => {
    e?.preventDefault?.();
    if (!editingTrack || updateMutation.isPending) return;
    if (!editTitle.trim()) {
      toast.error('Track title cannot be empty.');
      return;
    }
    updateMutation.mutate({
      id: editingTrack._id,
      title: editTitle.trim(),
      category: editCategory.trim(),
    });
  };

  const usageDetail = usageDetailRes?.data || null;
  const usageMeta = usageDetailRes?.meta || { page: 1, total: 0, totalPages: 1 };
  const usageQuotes = usageDetail?.quotes || [];

  const openUsageDetails = (assetId) => {
    setUsageAssetId(assetId);
    setUsagePage(1);
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 font-sans">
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
          <p className="text-2xl font-bold text-warning mt-1">{archivedCount}</p>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <p className="text-[11px] font-medium text-foreground-tertiary uppercase tracking-wider flex items-center gap-1">
            <HardDrive size={12} />
            Page Storage
          </p>
          <p className="text-2xl font-bold text-foreground mt-1">{formatBytes(pageStorageBytes)}</p>
        </div>
      </div>

      {/* Compact Multi-File Audio Upload Card */}
      <form
        onSubmit={handleUploadSubmit}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isUploading) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (isUploading) return;
          const droppedFiles = e.dataTransfer?.files;
          if (droppedFiles?.length) {
            handleFileSelect({ target: { files: droppedFiles, value: '' } });
          }
        }}
        className={`rounded-xl border-2 border-dashed px-4 py-4 sm:px-5 space-y-4 transition-colors duration-150 ${
          isDragOver
            ? 'border-primary bg-primary/5'
            : 'border-border/80 bg-card hover:border-primary/45'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: Cloud Upload Icon + Title & Supporting Text */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/15 text-primary flex items-center justify-center shrink-0">
              <CloudUpload size={21} strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-foreground leading-tight">
                Upload Audio Tracks
              </h2>
              <p className="text-xs text-foreground-tertiary mt-0.5 truncate">
                MP3, WAV, AAC, M4A, OGG, FLAC &middot; Max 10 MB each &middot; SHA-256 duplicate protection
              </p>
            </div>
          </div>

          {/* Middle: Subtle Decorative Audio Waveform (Desktop) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center gap-1 h-9 px-3 shrink-0 select-none"
          >
            {WAVEFORM_BARS.map((height, idx) => (
              <span
                key={idx}
                style={{ height: `${height}%` }}
                className="w-1 rounded-full bg-primary/25 transition-all duration-200"
              />
            ))}
          </div>

          {/* Right: Split Upload Button with Functional Dropdown */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="audio/*,.mp3,.wav,.aac,.m4a,.ogg,.flac"
            onChange={handleFileSelect}
            className="hidden"
          />
          <div className="inline-flex items-center rounded-lg bg-primary text-primary-foreground shadow-xs self-start md:self-auto shrink-0 overflow-hidden">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 h-10 px-4 text-xs sm:text-sm font-medium hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Upload size={15} />
              <span>{uploadQueue.length > 0 ? 'Add More Files' : 'Select Audio Files'}</span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={isUploading}
                  aria-label="More upload options"
                  className="inline-flex items-center justify-center h-10 w-9 border-l border-primary-foreground/20 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <ChevronDown size={15} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs cursor-pointer"
                >
                  <Upload size={13} className="mr-2" />
                  Select Audio Files
                </DropdownMenuItem>
                {queuedCount > 0 && (
                  <DropdownMenuItem
                    onClick={() => runQueueUpload(['queued'])}
                    className="text-xs cursor-pointer"
                  >
                    <CloudUpload size={13} className="mr-2" />
                    Upload {queuedCount} Queued {queuedCount === 1 ? 'File' : 'Files'}
                  </DropdownMenuItem>
                )}
                {retryableFailedCount > 0 && (
                  <DropdownMenuItem
                    onClick={handleRetryFailed}
                    className="text-xs cursor-pointer text-destructive focus:text-destructive"
                  >
                    <RefreshCw size={13} className="mr-2" />
                    Retry Failed ({retryableFailedCount})
                  </DropdownMenuItem>
                )}
                {uploadQueue.length > 0 && (
                  <DropdownMenuItem
                    onClick={() => {
                      setUploadQueue([]);
                      setUploadSummary(null);
                    }}
                    className="text-xs cursor-pointer"
                  >
                    <X size={13} className="mr-2" />
                    Clear Upload Queue
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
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
                  className="w-full h-9 px-3 rounded-md border border-border bg-background text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {queuedCount > 0 && (
                  <Button
                    type="submit"
                    disabled={isUploading}
                    className="h-9 px-4 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold cursor-pointer"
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
                    className="h-9 px-3 rounded-md border-destructive/40 text-destructive hover:bg-destructive/10 text-xs font-semibold cursor-pointer"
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
                    className="h-9 px-3 rounded-md text-xs cursor-pointer"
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
                          className="h-7 px-2 rounded-md border border-border bg-card text-xs font-medium text-foreground w-full max-w-[260px]"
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
                              ? 'bg-warning-subtle text-warning'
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
                      className="self-end sm:self-center p-1.5 rounded-md text-foreground-tertiary hover:text-foreground hover:bg-muted cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Final Batch Summary */}
          </div>
        )}

        {/* Compact Session Upload Summary (persists cleanly even after completed queue items auto-clear) */}
        {uploadSummary && !isUploading && (
          <div className="rounded-lg border border-border/60 bg-muted/40 px-3.5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-semibold text-foreground">Upload Summary:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                {uploadSummary.uploaded} newly uploaded
              </span>
              <span className="text-warning font-medium">
                {uploadSummary.duplicates} already existed
              </span>
              <span className="text-destructive font-medium">
                {uploadSummary.failed} failed
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUploadSummary(null)}
              aria-label="Dismiss upload summary"
              className="p-1 rounded-md text-foreground-tertiary hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
            >
              <X size={13} />
            </button>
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
            className="w-full h-10 pl-9 pr-3.5 rounded-md border border-border bg-card text-sm text-foreground placeholder:text-foreground-tertiary focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={categoryFilter}
            onValueChange={(value) => {
              setCategoryFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by category"
              className="w-44 h-10 rounded-md border-border bg-card text-xs font-medium text-foreground"
            >
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {availableCategories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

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
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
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
              className="self-start sm:self-auto rounded-md text-xs cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-card hover:bg-muted text-foreground font-medium text-[11px] shrink-0 self-start sm:self-center"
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
                      className="h-7 px-2 rounded-md text-[11px] cursor-pointer"
                    >
                      Prev
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={usageMeta.page >= usageMeta.totalPages}
                      onClick={() => setUsagePage((p) => Math.min(usageMeta.totalPages, p + 1))}
                      className="h-7 px-2 rounded-md text-[11px] cursor-pointer"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-warning">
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
          <Button variant="outline" size="sm" onClick={() => refetch()} className="rounded-md cursor-pointer">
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

      {/* Modern Audio Track List (Unified Desktop, Tablet & Mobile) */}
      {!isLoading && !isError && tracks.length > 0 && (
        <>
          <div className="space-y-2">
            {tracks.map((track) => (
              <MusicTrackRow
                key={track._id}
                track={track}
                formatBytes={formatBytes}
                formatDate={formatDate}
                onStartEdit={startEdit}
                onRequestDelete={setDeleteTargetTrack}
                onToggleArchive={(t) =>
                  archiveMutation.mutate({
                    id: t._id,
                    archived: t.status !== 'archived',
                  })
                }
                isArchiving={archiveMutation.isPending}
                onOpenUsage={openUsageDetails}
              />
            ))}
          </div>

          {/* Unified Server-Side Pagination */}
          <Pagination
            currentPage={meta.page}
            totalPages={meta.totalPages}
            totalItems={meta.total}
            itemsPerPage={limit}
            onPageChange={setPage}
            onItemsPerPageChange={(newLimit) => {
              setLimit(newLimit);
              setPage(1);
            }}
            itemsPerPageOptions={[10, 15, 25, 50]}
            label="tracks"
          />
        </>
      )}

      {/* Edit Music Track Modal */}
      <Dialog
        open={Boolean(editingTrack)}
        onOpenChange={(open) => {
          if (!open && !updateMutation.isPending) setEditingTrack(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-foreground">
              Edit Music Track
            </DialogTitle>
            <DialogDescription className="text-xs text-foreground-secondary">
              Update track title and category metadata. Audio file and quote associations remain unchanged.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 pt-1">
            {editingTrack && (
              <div className="rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-xs text-foreground-secondary flex items-center justify-between gap-2">
                <span className="truncate font-medium text-foreground">
                  {editingTrack.originalName}
                </span>
                <span className="shrink-0 text-foreground-tertiary">
                  {formatBytes(editingTrack.fileSize)}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="edit-music-title" className="block text-xs font-medium text-foreground">
                Track Title
              </label>
              <input
                id="edit-music-title"
                type="text"
                required
                maxLength={150}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                disabled={updateMutation.isPending}
                placeholder="Enter track title"
                className="w-full h-9 px-3 rounded-md border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-music-category" className="block text-xs font-medium text-foreground">
                Category
              </label>
              <input
                id="edit-music-category"
                type="text"
                maxLength={100}
                list="music-category-suggestions"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                disabled={updateMutation.isPending}
                placeholder="e.g. ambient, piano, faith"
                className="w-full h-9 px-3 rounded-md border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <datalist id="music-category-suggestions">
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={updateMutation.isPending}
                onClick={() => setEditingTrack(null)}
                className="rounded-md cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={updateMutation.isPending || !editTitle.trim()}
                className="rounded-md cursor-pointer"
              >
                {updateMutation.isPending ? (
                  <>
                    <Loader2 size={14} className="mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Track Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTargetTrack)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTargetTrack(null);
        }}
        variant="delete"
        title="Delete Music Track"
        description={
          deleteTargetTrack
            ? `Permanently delete "${deleteTargetTrack.title}"? This removes the audio file from cloud storage and cannot be undone.`
            : 'Permanently delete this track?'
        }
        confirmLabel={deleteMutation.isPending ? 'Deleting...' : 'Delete Track'}
        onConfirm={() => {
          if (deleteTargetTrack?._id) {
            deleteMutation.mutate(deleteTargetTrack._id);
          }
        }}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
