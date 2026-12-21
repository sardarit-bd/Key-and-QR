'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  QrCode,
  Users,
  CheckCircle2,
  X,
  Trash2,
  AlertCircle,
  Sparkles,
  Link2,
  Check,
  Loader2,
  User,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '@/lib/api';
import AdminSearchInput from '@/components/dashboard/admin/common/AdminSearchInput';
import { useDebounce } from '@/hooks/search-with-debounce/useDebounce';
import Pagination from '@/components/ui/Pagination';
import {
  useAssignableTags,
  useAssignableUsers,
  useQuoteAssignments,
  useBulkAssignQuotes,
  useDeleteAssignment,
} from '@/hooks/dashboard/useAdminQuoteAssignment';
import { getCategoryBadgeClass, getCategoryLabel } from '@/components/public/quote/category';
import { resolveAdminQuoteCardData } from './adminQuoteCard.utils';

function getOrderAndCustomerSummary(tag) {
  if (!tag) return 'No Order · No Customer';
  const orderObj = tag.assignedOrderId || tag.order;
  let orderStr = '';
  let customerStr = '';

  if (orderObj) {
    if (orderObj.orderNumber) orderStr = `Order #${orderObj.orderNumber}`;
    else if (orderObj._id) orderStr = `Order #${orderObj._id.slice(-8).toUpperCase()}`;
    else if (typeof orderObj === 'string') orderStr = `Order #${orderObj.slice(-8).toUpperCase()}`;
  } else if (tag.orderId) {
    orderStr = `Order #${tag.orderId.toString().slice(-8).toUpperCase()}`;
  }

  if (tag.owner?.name) {
    customerStr = tag.owner.name;
  } else if (tag.assignedOrderId?.guestCustomer?.fullName) {
    customerStr = tag.assignedOrderId.guestCustomer.fullName;
  } else if (tag.owner?.email) {
    customerStr = tag.owner.email.split('@')[0];
  } else if (tag.assignedOrderId?.guestCustomer?.email) {
    customerStr = tag.assignedOrderId.guestCustomer.email.split('@')[0];
  } else if (tag.assignedOrderId) {
    customerStr = 'Guest Customer';
  }

  if (orderStr && customerStr) return `${orderStr} · ${customerStr}`;
  if (orderStr) return `${orderStr} · No Customer`;
  if (customerStr) return `No Order · ${customerStr}`;
  return 'No Order · No Customer';
}

export default function AdminQuoteAssignPage({ quoteId }) {
  const [targetType, setTargetType] = useState('tag'); // 'tag' | 'user'
  const [imgError, setImgError] = useState(false);

  const [tagSearch, setTagSearch] = useState('');
  const [tagPage, setTagPage] = useState(1);
  const debouncedTagSearch = useDebounce(tagSearch, 300);

  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const debouncedUserSearch = useDebounce(userSearch, 300);

  // Selected items: Map<id, { id, label, sublabel }>
  const [selectedItems, setSelectedItems] = useState(new Map());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  // Fetch the quote directly so page refresh & direct URL work reliably
  const {
    data: quote,
    isLoading: quoteLoading,
    isError: quoteError,
    error: quoteErrObj,
    refetch: refetchQuote,
  } = useQuery({
    queryKey: ['admin-quote-detail', quoteId],
    queryFn: async () => {
      const res = await api.get(`/quotes/${quoteId}`);
      return res.data?.data || res.data;
    },
    enabled: Boolean(quoteId),
    retry: 1,
  });

  const { data: tagData, isLoading: tagsLoading } = useAssignableTags({
    search: debouncedTagSearch,
    page: tagPage,
    limit: 10,
  });

  const { data: userData, isLoading: usersLoading } = useAssignableUsers({
    search: debouncedUserSearch,
    page: userPage,
    limit: 10,
  });

  const {
    data: quoteAssignmentsData,
    isLoading: assignmentsLoading,
    refetch: refetchAssignments,
  } = useQuoteAssignments({ quote: quoteId, isActive: true });

  const bulkAssignMutation = useBulkAssignQuotes();
  const deleteAssignmentMutation = useDeleteAssignment();

  const currentAssignments = useMemo(
    () => quoteAssignmentsData?.data || [],
    [quoteAssignmentsData]
  );

  const alreadyAssignedTagIds = useMemo(() => {
    const set = new Set();
    currentAssignments.forEach((a) => {
      if (a.assignmentType === 'tag' && a.tag) {
        const id = a.tag._id?.toString() || (typeof a.tag === 'string' ? a.tag : null);
        if (id) set.add(id);
      }
    });
    return set;
  }, [currentAssignments]);

  const alreadyAssignedUserIds = useMemo(() => {
    const set = new Set();
    currentAssignments.forEach((a) => {
      if (a.assignmentType === 'user' && a.user) {
        const id = a.user._id?.toString() || (typeof a.user === 'string' ? a.user : null);
        if (id) set.add(id);
      }
    });
    return set;
  }, [currentAssignments]);

  const currentTagAssignments = useMemo(
    () => currentAssignments.filter((a) => a.assignmentType === 'tag'),
    [currentAssignments]
  );
  const currentUserAssignments = useMemo(
    () => currentAssignments.filter((a) => a.assignmentType === 'user'),
    [currentAssignments]
  );

  const tags = tagData?.data || [];
  const tagMeta = tagData?.meta || { page: 1, totalPage: 1, total: 0 };

  const users = userData?.data || [];
  const userMeta = userData?.meta || { page: 1, totalPage: 1, total: 0 };

  const handleTargetTypeChange = (type) => {
    if (type !== targetType) {
      setTargetType(type);
      setSelectedItems(new Map());
    }
  };

  const toggleItem = (id, label, sublabel) => {
    setSelectedItems((prev) => {
      const next = new Map(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.set(id, { id, label, sublabel });
      }
      return next;
    });
  };

  const removeItem = (id) => {
    setSelectedItems((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  };

  const handleSelectAvailable = () => {
    if (targetType === 'tag') {
      const available = tags.filter((t) => !alreadyAssignedTagIds.has(t._id?.toString()));
      if (available.length === 0) {
        toast('No available QR tags on this page to select');
        return;
      }
      setSelectedItems((prev) => {
        const next = new Map(prev);
        available.forEach((t) => {
          const id = t._id?.toString();
          next.set(id, {
            id,
            label: t.tagCode,
            sublabel: getOrderAndCustomerSummary(t),
          });
        });
        return next;
      });
    } else {
      const available = users.filter((u) => !alreadyAssignedUserIds.has(u._id?.toString()));
      if (available.length === 0) {
        toast('No available customers on this page to select');
        return;
      }
      setSelectedItems((prev) => {
        const next = new Map(prev);
        available.forEach((u) => {
          const id = u._id?.toString();
          next.set(id, {
            id,
            label: u.name || u.email?.split('@')[0] || 'Customer',
            sublabel: u.email,
          });
        });
        return next;
      });
    }
  };

  const handleAssignSubmit = async () => {
    if (selectedItems.size === 0 || !quoteId) return;

    setIsSubmitting(true);
    const toastId = toast.loading(
      `Assigning quote to ${selectedItems.size} ${targetType === 'tag' ? 'QR tag(s)' : 'customer(s)'}...`
    );

    try {
      const targetIds = Array.from(selectedItems.keys());
      const res = await bulkAssignMutation.mutateAsync({
        quote: quoteId,
        assignmentType: targetType,
        targetIds,
      });

      const newlyAssigned = res?.summary?.newlyAssigned ?? targetIds.length;
      toast.success(
        `Successfully assigned to ${newlyAssigned} ${targetType === 'tag' ? 'QR tag(s)' : 'customer(s)'}`,
        { id: toastId }
      );

      setSelectedItems(new Map());
      await refetchAssignments();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to assign quote', { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveAssignment = async (assignmentId) => {
    setRemovingId(assignmentId);
    try {
      await deleteAssignmentMutation.mutateAsync(assignmentId);
      toast.success('Assignment removed');
      await refetchAssignments();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to remove assignment');
    } finally {
      setRemovingId(null);
    }
  };

  if (quoteLoading) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 animate-pulse">
        <div className="h-8 w-44 bg-muted rounded-md" />
        <div className="h-28 bg-card border border-border rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-24 bg-card border border-border rounded-xl" />
          <div className="h-24 bg-card border border-border rounded-xl" />
        </div>
        <div className="h-72 bg-card border border-border rounded-xl" />
      </div>
    );
  }

  if (quoteError || !quote) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        <Link
          href="/dashboard/admin/quotes"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Quotes</span>
        </Link>

        <div className="bg-card border border-rose-500/30 rounded-xl p-10 text-center space-y-3">
          <AlertCircle className="w-10 h-10 mx-auto text-rose-500" />
          <h2 className="text-base font-bold text-foreground">Quote not found</h2>
          <p className="text-xs sm:text-sm text-foreground-secondary max-w-md mx-auto">
            {quoteErrObj?.response?.data?.message ||
              'The quote you are trying to assign could not be loaded or no longer exists.'}
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => refetchQuote()}
              className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 cursor-pointer"
            >
              Try Again
            </button>
            <Link
              href="/dashboard/admin/quotes"
              className="px-4 py-2 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-medium"
            >
              Return to All Quotes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const categoryLabel = quote.category ? getCategoryLabel(quote.category) : '';
  const cardData = resolveAdminQuoteCardData(quote, categoryLabel);
  const showArtworkImg = cardData.hasArtwork && !imgError;
  const selectedList = Array.from(selectedItems.values());
  const selectedCount = selectedItems.size;
  const assignButtonLabel =
    selectedCount > 0
      ? `Assign to ${selectedCount} ${
          targetType === 'tag'
            ? selectedCount === 1
              ? 'QR Tag'
              : 'QR Tags'
            : selectedCount === 1
            ? 'Customer'
            : 'Customers'
        }`
      : targetType === 'tag'
      ? 'Select QR Tags to Assign'
      : 'Select Customers to Assign';

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-20 font-sans">
      {/* A. Page Header */}
      <div className="space-y-3">
        <Link
          href="/dashboard/admin/quotes"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Quotes</span>
        </Link>
      </div>

      {/* B. Selected Quote Preview */}
      <section className="bg-card border border-border/80 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center shadow-2xs">
        <div className="w-full sm:w-36 h-32 sm:h-24 rounded-xl shrink-0 border border-border/70 bg-muted/25 flex items-center justify-center p-1.5 overflow-hidden">
          {showArtworkImg ? (
            <img
              src={cardData.artworkUrl}
              alt={cardData.displayTitle}
              onError={() => setImgError(true)}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-md"
            />
          ) : (
            <div
              style={cardData.fallbackBgStyle}
              className="w-full h-full rounded-md flex items-center justify-center p-2 text-center text-white"
            >
              <Sparkles className="w-4 h-4 opacity-80" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
              Selected Quote
            </p>
            <h2 className="text-sm sm:text-base font-semibold text-foreground leading-snug line-clamp-2 mt-0.5">
              {cardData.isFallbackTitle ? cardData.displayTitle : `“${cardData.displayTitle}”`}
            </h2>
            {cardData.authorName && (
              <p className="text-xs sm:text-sm text-foreground-secondary font-medium mt-0.5">
                — {cardData.authorName}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {quote.category && (
              <span
                className={`text-xs px-2 py-0.5 rounded-sm font-medium capitalize border ${getCategoryBadgeClass(
                  quote.category
                )}`}
              >
                {categoryLabel}
              </span>
            )}
            <span
              className={`text-xs px-2 py-0.5 rounded-sm font-medium border ${
                quote.isActive !== false
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
              }`}
            >
              {quote.isActive !== false ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </section>

      {/* Main 2-column Workflow: Left = Choose Type + Select Recipients, Right = Summary & Current Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6 items-start">
        {/* LEFT COLUMN: Step 1 (Type) & Step 2 (Recipients) */}
        <div className="space-y-6">
          {/* C. Assignment Type */}
          <section className="space-y-2.5">
            <h2 className="text-sm font-semibold text-foreground">
              1. Choose Assignment Type
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleTargetTypeChange('tag')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  targetType === 'tag'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-border bg-card hover:bg-muted/40'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-md shrink-0 flex items-center justify-center ${
                    targetType === 'tag'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground-secondary'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">Assign to QR Tags</p>
                  <p className="text-xs text-foreground-secondary mt-0.5 leading-relaxed">
                    Make this quote available when someone scans selected QR tags.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTargetTypeChange('user')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  targetType === 'user'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-border bg-card hover:bg-muted/40'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-md shrink-0 flex items-center justify-center ${
                    targetType === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground-secondary'
                  }`}
                >
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">Assign to Customers</p>
                  <p className="text-xs text-foreground-secondary mt-0.5 leading-relaxed">
                    Assign this quote directly to selected customers.
                  </p>
                </div>
              </button>
            </div>
          </section>

          {/* D & E. Recipient Search & List */}
          <section className="bg-card border border-border/80 rounded-xl p-4 sm:p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                2. Select {targetType === 'tag' ? 'QR Tags' : 'Customers'}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAvailable}
                  className="px-2.5 py-1.5 rounded-md border border-border bg-background hover:bg-muted text-xs font-medium text-foreground cursor-pointer transition-colors"
                >
                  Select All Available
                </button>
                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedItems(new Map())}
                    className="px-2.5 py-1.5 rounded-md border border-border bg-background hover:bg-muted text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer transition-colors"
                  >
                    Clear Selection
                  </button>
                )}
              </div>
            </div>

            {targetType === 'tag' ? (
              <AdminSearchInput
                value={tagSearch}
                onChange={(val) => {
                  setTagSearch(val);
                  setTagPage(1);
                }}
                placeholder="Search by QR tag code or order..."
              />
            ) : (
              <AdminSearchInput
                value={userSearch}
                onChange={(val) => {
                  setUserSearch(val);
                  setUserPage(1);
                }}
                placeholder="Search customers by name or email..."
              />
            )}

            {/* List */}
            {targetType === 'tag' ? (
              tagsLoading ? (
                <div className="space-y-2 py-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-14 bg-muted/60 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : tags.length === 0 ? (
                <div className="py-10 text-center text-xs sm:text-sm text-foreground-secondary">
                  No QR tags found matching your search.
                </div>
              ) : (
                <div className="divide-y divide-border/60 border border-border/60 rounded-xl overflow-hidden">
                  {tags.map((tag) => {
                    const id = tag._id?.toString();
                    const isAlreadyAssigned = alreadyAssignedTagIds.has(id);
                    const isSelected = selectedItems.has(id);
                    const summaryText = getOrderAndCustomerSummary(tag);

                    return (
                      <div
                        key={id}
                        onClick={() => {
                          if (!isAlreadyAssigned) toggleItem(id, tag.tagCode, summaryText);
                        }}
                        className={`flex items-center justify-between gap-3 p-3 transition-colors ${
                          isAlreadyAssigned
                            ? 'bg-muted/25 opacity-65 cursor-not-allowed'
                            : isSelected
                            ? 'bg-primary/5 cursor-pointer'
                            : 'bg-card hover:bg-muted/35 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                              isAlreadyAssigned
                                ? 'border-border bg-muted text-muted-foreground'
                                : isSelected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background'
                            }`}
                          >
                            {(isSelected || isAlreadyAssigned) && <Check className="w-3.5 h-3.5" />}
                          </div>

                          <div className="min-w-0">
                            <p className="font-mono text-xs sm:text-sm font-semibold text-foreground truncate">
                              {tag.tagCode}
                            </p>
                            <p className="text-xs text-foreground-secondary truncate">
                              {summaryText}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-sm font-medium border shrink-0 ${
                            isAlreadyAssigned
                              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                          }`}
                        >
                          {isAlreadyAssigned ? 'Already Assigned' : 'Available'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )
            ) : usersLoading ? (
              <div className="space-y-2 py-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-14 bg-muted/60 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="py-10 text-center text-xs sm:text-sm text-foreground-secondary">
                No customers found matching your search.
              </div>
            ) : (
              <div className="divide-y divide-border/60 border border-border/60 rounded-xl overflow-hidden">
                {users.map((user) => {
                  const id = user._id?.toString();
                  const isAlreadyAssigned = alreadyAssignedUserIds.has(id);
                  const isSelected = selectedItems.has(id);
                  const displayName = user.name || user.email?.split('@')[0] || 'Customer';

                  return (
                    <div
                      key={id}
                      onClick={() => {
                        if (!isAlreadyAssigned) toggleItem(id, displayName, user.email);
                      }}
                      className={`flex items-center justify-between gap-3 p-3 transition-colors ${
                        isAlreadyAssigned
                          ? 'bg-muted/25 opacity-65 cursor-not-allowed'
                          : isSelected
                          ? 'bg-primary/5 cursor-pointer'
                          : 'bg-card hover:bg-muted/35 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                            isAlreadyAssigned
                              ? 'border-border bg-muted text-muted-foreground'
                              : isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-background'
                          }`}
                        >
                          {(isSelected || isAlreadyAssigned) && <Check className="w-3.5 h-3.5" />}
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                            {displayName}
                          </p>
                          <p className="text-xs text-foreground-secondary truncate">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-sm font-medium border shrink-0 ${
                          isAlreadyAssigned
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                        }`}
                      >
                        {isAlreadyAssigned ? 'Already Assigned' : 'Available'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {targetType === 'tag' && tagMeta.totalPage > 1 && (
              <Pagination
                currentPage={tagPage}
                totalPages={tagMeta.totalPage}
                onPageChange={setTagPage}
              />
            )}
            {targetType === 'user' && userMeta.totalPage > 1 && (
              <Pagination
                currentPage={userPage}
                totalPages={userMeta.totalPage}
                onPageChange={setUserPage}
              />
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: Selection Summary + Confirm Action + Current Assignments */}
        <div className="space-y-6">
          {/* G. Selection Summary & Final Action */}
          <section className="bg-card border border-border/80 rounded-xl p-4 sm:p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                3. Review & Confirm
              </h2>
              <span className="text-xs font-semibold text-primary">
                {selectedCount} selected
              </span>
            </div>

            {selectedList.length === 0 ? (
              <p className="text-xs text-foreground-secondary py-2">
                Select one or more eligible {targetType === 'tag' ? 'QR tags' : 'customers'} from the list to assign this quote.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                {selectedList.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-primary/10 text-primary border border-primary/25 text-xs font-medium"
                  >
                    <span className="truncate max-w-[160px]">{item.label}</span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.label}`}
                      className="hover:text-primary/70 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleAssignSubmit}
              disabled={selectedCount === 0 || isSubmitting}
              className="w-full h-10 px-4 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-45 disabled:cursor-not-allowed font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              <span>{assignButtonLabel}</span>
            </button>
          </section>

          {/* F. Current Assignments */}
          <section className="bg-card border border-border/80 rounded-xl p-4 sm:p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Current Assignments
              </h2>
              <span className="text-xs text-foreground-secondary font-medium">
                {currentAssignments.length} active
              </span>
            </div>

            {assignmentsLoading ? (
              <div className="space-y-2">
                <div className="h-10 bg-muted/60 rounded-lg animate-pulse" />
                <div className="h-10 bg-muted/60 rounded-lg animate-pulse" />
              </div>
            ) : currentAssignments.length === 0 ? (
              <p className="text-xs text-foreground-secondary py-2">
                This quote has not been assigned to any QR tags or customers yet.
              </p>
            ) : (
              <div className="space-y-4">
                {currentTagAssignments.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR Tags ({currentTagAssignments.length})</span>
                    </p>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {currentTagAssignments.map((a) => (
                        <div
                          key={a._id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-border/60 bg-muted/25 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-mono font-semibold text-foreground truncate">
                              {a.tag?.tagCode || 'QR Tag'}
                            </p>
                            <p className="text-[11px] text-foreground-secondary flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              <span>Assigned</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAssignment(a._id)}
                            disabled={removingId === a._id}
                            aria-label="Remove tag assignment"
                            className="p-1.5 rounded-md text-foreground-secondary hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            {removingId === a._id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {currentUserAssignments.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      <span>Customers ({currentUserAssignments.length})</span>
                    </p>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {currentUserAssignments.map((a) => (
                        <div
                          key={a._id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-border/60 bg-muted/25 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {a.user?.name || a.user?.email || 'Customer'}
                            </p>
                            {a.user?.email && (
                              <p className="text-[11px] text-foreground-secondary truncate">
                                {a.user.email}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAssignment(a._id)}
                            disabled={removingId === a._id}
                            aria-label="Remove customer assignment"
                            className="p-1.5 rounded-md text-foreground-secondary hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            {removingId === a._id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '12px',
            background: 'var(--popover)',
            color: 'var(--popover-foreground)',
            border: '1px solid var(--border)',
          },
        }}
      />
    </div>
  );
}
