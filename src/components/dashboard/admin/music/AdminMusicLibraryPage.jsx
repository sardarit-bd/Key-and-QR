'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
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

  // Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');

  // Inline delete confirmation & usage details drawer state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [usageAssetId, setUsageAssetId] = useState(null);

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

  // Live usage detail query for selected asset (GET /music/:id)
  const {
    data: usageDetailRes,
    isLoading: isUsageLoading,
    isError: isUsageError,
  } = useQuery({
    queryKey: ['admin-music-detail', usageAssetId],
    queryFn: () => adminMusicService.getMusicById(usageAssetId),
    enabled: Boolean(usageAssetId),
    staleTime: 10_000,
  });

  const tracks = listResponse?.data || [];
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
      queryClient.invalidateQueries({ queryKey: ['admin-music-detail', usageAssetId] });
    }
  };

  // Upload handler
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const extValid = ALLOWED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
    const mimeValid = file.type.startsWith('audio/');
    if (!extValid || !mimeValid) {
      toast.error('Please select a valid audio file (MP3, WAV, AAC, M4A, OGG, FLAC).');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error(`File is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Maximum allowed size is 10 MB.`);
      return;
    }

    setSelectedFile(file);
    setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setUploadProgress(0);
    try {
      const res = await adminMusicService.uploadMusic({
        file: selectedFile,
        title: uploadTitle,
        category: uploadCategory,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });

      const isDuplicate = Boolean(res?.data?.duplicate);
      if (isDuplicate) {
        toast('Identical audio file already exists in the Music Library. Reusing existing track.', {
          icon: 'ℹ️',
          duration: 5000,
        });
      } else {
        toast.success('Audio track uploaded to Music Library!');
      }

      setSelectedFile(null);
      setUploadTitle('');
      setUploadCategory('');
      setUploadProgress(0);
      invalidateMusicQueries();
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Audio upload failed. Please try again.';
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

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

      {/* Simple Single-File Upload Card */}
      <form
        onSubmit={handleUploadSubmit}
        className="rounded-2xl border border-border/70 bg-card p-5 space-y-4 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
              <Upload size={16} className="text-primary" />
              Upload Audio Track
            </h2>
            <p className="text-xs text-foreground-tertiary mt-0.5">
              MP3, WAV, AAC, M4A, OGG, or FLAC &middot; Max 10 MB &middot; Automatic duplicate detection.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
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
            {selectedFile ? 'Change File' : 'Select Audio File'}
          </Button>
        </div>

        {selectedFile && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-border/50 items-end">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-medium text-foreground-tertiary mb-1">
                Title (optional)
              </label>
              <input
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Track title"
                disabled={isUploading}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:border-primary"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-medium text-foreground-tertiary mb-1">
                Category (optional)
              </label>
              <input
                type="text"
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                placeholder="e.g. ambient, piano, faith"
                disabled={isUploading}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:border-primary"
              />
            </div>
            <div className="md:col-span-3 flex items-center gap-2">
              <Button
                type="submit"
                disabled={isUploading}
                className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold cursor-pointer"
              >
                {isUploading ? (
                  <>
                    <Loader2 size={14} className="mr-1.5 animate-spin" />
                    {uploadProgress}%
                  </>
                ) : (
                  'Upload to Library'
                )}
              </Button>
              {!isUploading && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setUploadTitle('');
                    setUploadCategory('');
                  }}
                  aria-label="Cancel selected file"
                  className="h-10 w-10 rounded-xl border border-border flex items-center justify-center text-foreground-tertiary hover:text-foreground cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="md:col-span-12 text-xs text-foreground-tertiary flex items-center justify-between">
              <span className="truncate">
                Selected: <strong className="text-foreground">{selectedFile.name}</strong> ({formatBytes(selectedFile.size)})
              </span>
              {isUploading && (
                <div className="w-40 h-1.5 bg-muted rounded-full overflow-hidden ml-4 shrink-0">
                  <div
                    className="h-full bg-primary transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>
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

      {/* Live Usage Detail Panel (GET /api/v1/music/:id) */}
      {usageAssetId && (
        <div className="rounded-2xl border border-primary/30 bg-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {isUsageLoading ? (
            <div className="flex items-center gap-2 text-xs text-foreground-secondary">
              <Loader2 size={14} className="animate-spin" />
              Loading live usage details...
            </div>
          ) : isUsageError || !usageDetail ? (
            <div className="text-xs text-destructive">Failed to load usage details for this track.</div>
          ) : (
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-sm text-foreground flex items-center gap-2">
                <Info size={15} className="text-primary" />
                Usage Details: {usageDetail.title}
              </p>
              <p className="text-foreground-secondary">
                Referenced by{' '}
                <strong className="text-foreground">
                  {usageDetail.usage?.referencedQuoteCount ?? usageDetail.usageCount ?? 0}
                </strong>{' '}
                quote(s) &middot; Stored usage count:{' '}
                <strong className="text-foreground">{usageDetail.usage?.usageCount ?? usageDetail.usageCount ?? 0}</strong>{' '}
                &middot; Format: <strong className="uppercase">{usageDetail.format || 'audio'}</strong> &middot; Status:{' '}
                <strong className="capitalize">{usageDetail.status}</strong>
              </p>
              {usageDetail.usage?.inUse && (
                <p className="text-amber-500">
                  This track is currently in use and protected from deletion. Archive it to hide it from new quotes while preserving playback.
                </p>
              )}
            </div>
          )}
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
                            onClick={() => setUsageAssetId(track._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 text-[11px] font-semibold cursor-pointer"
                            title="View live usage details"
                          >
                            <Info size={12} />
                            {track.usageCount || 0} {track.usageCount === 1 ? 'quote' : 'quotes'}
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
                      onClick={() => setUsageAssetId(track._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold cursor-pointer"
                    >
                      <Info size={12} />
                      {track.usageCount || 0} {track.usageCount === 1 ? 'quote' : 'quotes'}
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
