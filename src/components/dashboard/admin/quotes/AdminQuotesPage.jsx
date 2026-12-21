'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Quote as QuoteIcon,
  Plus,
  Search,
  Eye,
  PenSquare,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Copy,
  MoreVertical,
  Calendar,
  Sparkles,
  Link2,
  QrCode,
  Users,
  Layers,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Music,
} from 'lucide-react';
import Link from 'next/link';
import { useAdminQuotes, useAdminQuoteActions } from '@/hooks/dashboard/useAdminQuotes';
import { useQuoteAssignments } from '@/hooks/dashboard/useAdminQuoteAssignment';
import dynamic from 'next/dynamic';
import ConfirmDialog from '../shared/ConfirmDialog';
import AdminSearchInput from '@/components/dashboard/admin/common/AdminSearchInput';
import AssignQuoteModal from './AssignQuoteModal';
import AdminQuoteCard from './AdminQuoteCard';

const QuoteDetailsModal = dynamic(() => import('./QuoteDetailsModal'), { ssr: false });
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
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useQuoteCategories } from '@/hooks/category/useQuoteCategories';
import { getCategoryBadgeClass, getCategoryLabel } from '@/components/public/quote/category';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const ACTIVE_FILTERS = [
  { value: 'all', label: 'All Status' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const ASSIGNMENT_FILTERS = [
  { value: 'all', label: 'All Assignments' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'unassigned', label: 'Unassigned' },
  { value: 'tags', label: 'Assigned to Tags' },
  { value: 'users', label: 'Assigned to Customers' },
];

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function isValidImageUrl(value) {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    !trimmed.includes('res.cloudinary.com/demo/') &&
    !trimmed.startsWith('/images/quote-bg/')
  );
}

function getQuoteCardData(quote) {
  const desktopElements =
    quote.editorData?.desktop?.elements ||
    quote.editorData?.elements ||
    [];
  const mobileElements = quote.editorData?.mobile?.elements || [];

  const desktopImageEl = desktopElements.find(
    (e) => e.type === 'image' && isValidImageUrl(e.imageData?.source?.url)
  );
  const mobileImageEl = mobileElements.find(
    (e) => e.type === 'image' && isValidImageUrl(e.imageData?.source?.url)
  );
  const visualBg = quote.editorData?.desktop?.background || quote.editorData?.mobile?.background;
  const visualBgImg =
    visualBg?.type === 'image' && isValidImageUrl(visualBg.source?.url)
      ? visualBg.source.url
      : null;
  const renderedThumbnail =
    (isValidImageUrl(quote.renderedImages?.desktop?.url) && quote.renderedImages.desktop.url) ||
    (isValidImageUrl(quote.renderedImages?.mobile?.url) && quote.renderedImages.mobile.url) ||
    null;

  const legacyImg = isValidImageUrl(quote.image?.url) ? quote.image.url : null;

  const rawCustomImg =
    renderedThumbnail ||
    desktopImageEl?.imageData?.source?.url ||
    mobileImageEl?.imageData?.source?.url ||
    visualBgImg ||
    legacyImg;

  const customImg = isValidImageUrl(rawCustomImg) ? rawCustomImg : null;

  let bgStyle = {};
  if (customImg) {
    bgStyle = {
      backgroundImage: `url(${customImg})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  } else if (visualBg?.type === 'solid' && visualBg.value) {
    bgStyle = { backgroundColor: visualBg.value };
  } else if (visualBg?.type === 'gradient' && visualBg.value) {
    bgStyle = { background: visualBg.value };
  } else {
    bgStyle = {
      background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e293b 100%)',
    };
  }

  const textEl =
    desktopElements.find((e) => e.type === 'text') ||
    mobileElements.find((e) => e.type === 'text');

  const rawText = textEl?.textData?.content?.trim() || quote.text?.trim() || '';
  const isImageOnly = !rawText || rawText.toLowerCase() === 'untitled quote';
  const displayTitle = isImageOnly ? 'Image Quote' : rawText;
  const authorName = (quote.author || '').replace(/^—\s*/, '').trim();
  const hasCustomArtwork = Boolean(customImg);

  const audioEl =
    desktopElements.find((e) => e.type === 'audio' && (e.audioData?.source || e.audioData?.musicAssetId)) ||
    mobileElements.find((e) => e.type === 'audio' && (e.audioData?.source || e.audioData?.musicAssetId)) ||
    null;
  const hasAudio = Boolean(
    audioEl ||
    (Array.isArray(quote.musicAssetIds) && quote.musicAssetIds.length > 0) ||
    quote.editorData?.desktop?.audio?.source ||
    quote.editorData?.mobile?.audio?.source
  );
  const audioTitle = audioEl?.audioData?.title?.trim() || null;

  return {
    bgStyle,
    bgUrl: customImg,
    quoteText: rawText,
    displayTitle,
    isImageOnly,
    hasCustomArtwork,
    authorName,
    hasAudio,
    audioTitle,
  };
}

function generatePageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, '...', totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
}

export default function AdminQuotesPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [isActive, setIsActive] = useState('all');
  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modals state
  const [selectedQuoteForAssign, setSelectedQuoteForAssign] = useState(null);
  const [selectedQuoteForView, setSelectedQuoteForView] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Queries
  const { data: quoteCategories = [] } = useQuoteCategories();

  const filters = { search, category, isActive, page, limit };
  const { data, isLoading, isError, error, refetch } = useAdminQuotes(filters);
  const { toggleQuoteActive, deleteQuote } = useAdminQuoteActions();

  // Active Assignments Query (Global Source of Truth)
  const {
    data: assignmentsData,
    refetch: refetchAssignments,
  } = useQuoteAssignments({ limit: 1000, isActive: true });

  const rawQuotes = data?.data || [];
  const meta = data?.meta || { page: 1, totalPage: 0, total: 0, limit: 10 };
  const assignments = assignmentsData?.data || [];

  // Lookup map: quoteId -> { tagCount, userCount, totalCount }
  const quoteAssignmentsSummaryMap = useMemo(() => {
    const map = new Map();
    assignments.forEach((a) => {
      if (a.isActive === false) return;
      const qId = a.quote?._id?.toString() || (typeof a.quote === 'string' ? a.quote : a.quote?.toString?.());
      if (!qId) return;

      if (!map.has(qId)) {
        map.set(qId, { tagCount: 0, userCount: 0, totalCount: 0 });
      }
      const entry = map.get(qId);
      entry.totalCount += 1;
      if (a.assignmentType === 'tag') {
        entry.tagCount += 1;
      } else if (a.assignmentType === 'user') {
        entry.userCount += 1;
      }
    });
    return map;
  }, [assignments]);

  // Client-side assignment filter
  const quotes = useMemo(() => {
    if (assignmentFilter === 'all') return rawQuotes;

    return rawQuotes.filter((quote) => {
      const qId = (quote._id || quote.id)?.toString();
      const summary = quoteAssignmentsSummaryMap.get(qId) || { tagCount: 0, userCount: 0, totalCount: 0 };

      if (assignmentFilter === 'assigned') return summary.totalCount > 0;
      if (assignmentFilter === 'unassigned') return summary.totalCount === 0;
      if (assignmentFilter === 'tags') return summary.tagCount > 0;
      if (assignmentFilter === 'users') return summary.userCount > 0;
      return true;
    });
  }, [rawQuotes, assignmentFilter, quoteAssignmentsSummaryMap]);

  // Categories Dropdown Options
  const categoryOptions = useMemo(() => {
    const set = new Map();
    set.set('all', { value: 'all', label: 'All Categories' });

    if (Array.isArray(quoteCategories)) {
      quoteCategories.forEach((cat) => {
        const val = cat.slug || cat._id || (cat.name ? String(cat.name).toLowerCase().replace(/\s+/g, '-').trim() : null);
        if (val) {
          set.set(val, { value: val, label: cat.name || getCategoryLabel(val) });
        }
      });
    }

    if (Array.isArray(rawQuotes)) {
      rawQuotes.forEach((q) => {
        if (q?.category && typeof q.category === 'string' && !set.has(q.category)) {
          set.set(q.category, { value: q.category, label: getCategoryLabel(q.category) });
        }
      });
    }

    return Array.from(set.values());
  }, [quoteCategories, rawQuotes]);

  // Pagination calculation
  const totalQuotes = meta?.total || rawQuotes.length;
  const totalPages = meta?.totalPage || Math.ceil(totalQuotes / limit) || 1;

  const handleSearchChange = useCallback((v) => { setSearch(v); setPage(1); }, []);
  const handleCategoryChange = useCallback((v) => { setCategory(v); setPage(1); }, []);
  const handleActiveChange = useCallback((v) => { setIsActive(v); setPage(1); }, []);
  const handleAssignmentFilterChange = useCallback((v) => { setAssignmentFilter(v); setPage(1); }, []);

  const handleDelete = useCallback((quote) => {
    setDeleteId(quote._id);
    setDeleteOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteId) return;
    try {
      await deleteQuote.mutateAsync(deleteId);
      refetchAssignments();
    } catch { }
    setDeleteOpen(false);
    setDeleteId(null);
  }, [deleteId, deleteQuote, refetchAssignments]);

  const handleDuplicate = async (quote) => {
    const toastId = toast.loading('Duplicating quote...');
    try {
      await api.post('/quotes', {
        text: `${quote.text} (Copy)`,
        author: quote.author || 'InspireTag',
        category: quote.category || 'love',
        editorData: quote.editorData || null,
      });
      toast.success('Quote duplicated', { id: toastId });
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to duplicate quote', { id: toastId });
    }
  };

  const openPreview = (quoteId) => {
    window.open(`/admin/quotes/preview?id=${quoteId}&mode=desktop`, '_blank');
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 font-sans">
      <div className="flex items-center justify-end">
        <Link
          href="/dashboard/admin/quotes/create-visual"
          className="inline-flex items-center justify-center gap-2 px-4.5 py-2.5 rounded-md bg-[#1E2025] hover:bg-[#282B32] text-white border border-[#323640] font-medium text-sm shadow-sm transition-all duration-200 active:scale-95 shrink-0 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/20"
        >
          <Plus size={16} />
          <span>Create Quote</span>
        </Link>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="bg-card border border-border/80 rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="lg:col-span-6">
            <AdminSearchInput
              value={search}
              onChange={handleSearchChange}
              placeholder="Search quotes by text, author or category..."
              className="w-full min-w-0"
              isLoading={isLoading}
            />
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-2">
            <Select value={category} onValueChange={handleCategoryChange}>
              <SelectTrigger className="w-full h-9.5 text-xs sm:text-sm rounded-md border-border bg-background">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="rounded-md max-h-64">
                {categoryOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs sm:text-sm">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="lg:col-span-2">
            <Select value={isActive} onValueChange={handleActiveChange}>
              <SelectTrigger className="w-full h-9.5 text-xs sm:text-sm rounded-md border-border bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="rounded-md">
                {ACTIVE_FILTERS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs sm:text-sm">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Assignment Filter */}
          <div className="lg:col-span-2">
            <Select value={assignmentFilter} onValueChange={handleAssignmentFilterChange}>
              <SelectTrigger className="w-full h-9.5 text-xs sm:text-sm rounded-md border-border bg-background">
                <SelectValue placeholder="Assignment" />
              </SelectTrigger>
              <SelectContent className="rounded-md">
                {ASSIGNMENT_FILTERS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs sm:text-sm">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* 3. Quotes Management List */}
      <div className="space-y-4">
        {isLoading && quotes.length === 0 ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div
                key={`skeleton-${i}`}
                className="h-40 bg-card rounded-2xl border border-border/80 p-4 sm:p-5 flex flex-col md:flex-row gap-5 animate-pulse"
              >
                <div className="w-full md:w-36 h-32 bg-muted rounded-xl shrink-0" />
                <div className="flex-1 space-y-3">
                  <div className="h-5 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/4" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
                <div className="w-full md:w-56 h-32 bg-muted rounded-xl shrink-0" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="p-12 text-center border border-dashed border-rose-500/30 rounded-2xl bg-card">
            <AlertCircle className="w-10 h-10 mx-auto mb-3 text-rose-500" />
            <h3 className="text-base font-bold text-foreground">Failed to load quotes</h3>
            <p className="text-xs text-foreground-secondary mt-1 max-w-md mx-auto">
              {error?.message || 'Something went wrong while fetching quotes.'}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 px-4 py-2 text-xs font-semibold rounded-md bg-primary text-white hover:bg-primary/90 shadow-xs"
            >
              Retry
            </button>
          </div>
        ) : quotes.length === 0 ? (
          <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card shadow-2xs">
            <QuoteIcon className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
            <h3 className="text-base font-bold text-foreground">No quotes found</h3>
            <p className="text-xs text-foreground-secondary mt-1 max-w-sm mx-auto">
              No quotes match your current filter criteria. Try adjusting your search or filters.
            </p>
            {(search || category !== 'all' || isActive !== 'all' || assignmentFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setIsActive('all');
                  setAssignmentFilter('all');
                  setPage(1);
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold rounded-md border border-border bg-background hover:bg-muted text-foreground"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            {quotes.map((quote) => {
              const qId = (quote._id || quote.id)?.toString();
              const summary = quoteAssignmentsSummaryMap.get(qId) || {
                tagCount: 0,
                userCount: 0,
                totalCount: 0,
              };

              return (
                <AdminQuoteCard
                  key={qId}
                  quote={quote}
                  summary={summary}
                  onAssign={setSelectedQuoteForAssign}
                  onView={setSelectedQuoteForView}
                  onOpenPreview={openPreview}
                  onToggleHero={async (targetQuote) => {
                    try {
                      const res = await api.patch(`/quotes/${targetQuote._id}/toggle-hero`);
                      toast.success(res.data?.message || 'Hero Quote status updated');
                      refetch?.();
                    } catch (err) {
                      toast.error(err.response?.data?.message || 'Failed to toggle Hero Quote');
                    }
                  }}
                  onDuplicate={handleDuplicate}
                  onToggleActive={(id) => toggleQuoteActive.mutate(id)}
                  onDelete={handleDelete}
                />
              );
            })}
          </div>
        )}

        {/* 4. Unified Server Pagination */}
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalQuotes}
          itemsPerPage={limit}
          onPageChange={setPage}
          onItemsPerPageChange={(newLimit) => {
            setLimit(newLimit);
            setPage(1);
          }}
          itemsPerPageOptions={[5, 10, 20, 50]}
          label="quotes"
        />
      </div>

      {/* 5. Assign Quote Modal */}
      {selectedQuoteForAssign && (
        <AssignQuoteModal
          open={Boolean(selectedQuoteForAssign)}
          onOpenChange={(open) => {
            if (!open) setSelectedQuoteForAssign(null);
          }}
          quote={selectedQuoteForAssign}
          onSuccess={() => {
            refetch();
            refetchAssignments();
          }}
        />
      )}

      {/* 6. Quote Details Modal */}
      {selectedQuoteForView && (
        <QuoteDetailsModal
          open={Boolean(selectedQuoteForView)}
          onOpenChange={(open) => {
            if (!open) setSelectedQuoteForView(null);
          }}
          quote={selectedQuoteForView}
          assignments={assignments}
          onOpenAssign={(quote) => {
            setSelectedQuoteForView(null);
            setSelectedQuoteForAssign(quote);
          }}
        />
      )}

      {/* 7. Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Quote"
        description="Are you sure you want to permanently delete this quote? Any active assignments will also be affected."
        confirmText="Delete Quote"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteQuote.isPending}
      />
    </div>
  );
}
