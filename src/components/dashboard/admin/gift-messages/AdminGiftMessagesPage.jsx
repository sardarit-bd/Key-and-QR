'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Gift,
  CheckCircle,
  XCircle,
  Tag,
  Plus,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '@/components/dashboard/user/dashboard/Card';
import AdminSearchInput from '@/components/dashboard/admin/common/AdminSearchInput';
import Pagination from '@/components/ui/Pagination';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { adminQuotesService } from '@/services/dashboard-service/admin-quotes.service';
import BulkAssignTagsModal from './BulkAssignTagsModal';
import api from '@/lib/api';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const SOURCE_OPTIONS = [
  { value: 'all', label: 'All Sources' },
  { value: 'website', label: 'Website' },
  { value: 'etsy', label: 'Etsy' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'manual', label: 'Manual' },
];

const STATUS_BADGE = {
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
  cancelled: 'bg-neutral-500/10 text-neutral-500 dark:text-neutral-400 border-neutral-500/20',
};

const SOURCE_BADGE = {
  website: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  etsy: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  tiktok: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
  manual: 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-300 border-neutral-500/20',
};

export default function AdminGiftMessagesPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPage: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [orderSource, setOrderSource] = useState('all');
  const [page, setPage] = useState(1);

  // Approve / Reject modal
  const [reviewItem, setReviewItem] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Assign to specific Physical QR Tag modal
  const [assignItem, setAssignItem] = useState(null);
  const [tagCodeInput, setTagCodeInput] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  // Controlled Bulk Approve & Bulk Assign state
  const [selectedPendingIds, setSelectedPendingIds] = useState([]);
  const [selectedApprovedIds, setSelectedApprovedIds] = useState([]);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);

  // Rejected Gift Revision modal
  const [reviseItem, setReviseItem] = useState(null);
  const [reviseText, setReviseText] = useState('');
  const [reviseNote, setReviseNote] = useState('');
  const [reviseSubmitting, setReviseSubmitting] = useState(false);

  const togglePendingSelect = (id) =>
    setSelectedPendingIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const toggleApprovedSelect = (id) =>
    setSelectedApprovedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const handleBulkApprove = async () => {
    if (selectedPendingIds.length === 0) return;
    setBulkApproving(true);
    try {
      const res = await adminQuotesService.bulkApproveGifts({ giftIds: selectedPendingIds });
      const data = res?.data || {};
      const ok = data.succeeded?.length || 0;
      const fail = data.failed?.length || 0;
      if (ok > 0) toast.success(`Approved ${ok} gift message(s)`);
      if (fail > 0) toast.error(`${fail} gift(s) failed approval`);
      setSelectedPendingIds([]);
      fetchGiftMessages();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk approval failed');
    } finally {
      setBulkApproving(false);
    }
  };

  const handleReviseSubmit = async () => {
    if (!reviseItem || !reviseText.trim()) return;
    setReviseSubmitting(true);
    try {
      await adminQuotesService.reviseRejectedGift(reviseItem._id, {
        text: reviseText.trim(),
        note: reviseNote.trim(),
      });
      toast.success('Gift message revised and returned to pending review');
      setReviseItem(null);
      setReviseText('');
      setReviseNote('');
      fetchGiftMessages();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to revise gift message');
    } finally {
      setReviseSubmitting(false);
    }
  };

  const handleCancelRejected = async (item) => {
    try {
      await adminQuotesService.cancelRejectedGift(item._id, {
        cancellationReason: 'Cancelled by admin after rejection',
        refundStatus: 'pending_manual',
      });
      toast.success('Rejected gift marked as cancelled (manual refund pending)');
      fetchGiftMessages();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to cancel gift');
    }
  };

  // Create Etsy / TikTok Paid Gift Order modal
  const [showExternalModal, setShowExternalModal] = useState(false);
  const [products, setProducts] = useState([]);
  const [extForm, setExtForm] = useState({
    orderSource: 'etsy',
    productId: '',
    quantity: 1,
    fullName: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    giftMessage: '',
    giftSenderName: '',
  });
  const [extSubmitting, setExtSubmitting] = useState(false);

  const fetchGiftMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminQuotesService.getPendingQuotes({
        search,
        status,
        type: 'gift',
        orderSource,
        page,
        limit: 10,
      });
      setItems(res?.data || []);
      setMeta(res?.meta || { page: 1, totalPage: 0, total: 0 });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load paid gift messages');
    } finally {
      setLoading(false);
    }
  }, [search, status, orderSource, page]);

  useEffect(() => {
    fetchGiftMessages();
  }, [fetchGiftMessages]);

  useEffect(() => {
    if (!showExternalModal || products.length > 0) return;
    api
      .get('/products', { params: { limit: 50 } })
      .then((res) => {
        const list = res?.data?.data || [];
        setProducts(list);
        if (list.length > 0 && !extForm.productId) {
          setExtForm((prev) => ({ ...prev, productId: list[0]._id }));
        }
      })
      .catch(() => {});
  }, [showExternalModal, products.length, extForm.productId]);

  const handleApprove = async () => {
    if (!reviewItem) return;
    setActionLoading(true);
    try {
      await adminQuotesService.approveQuote(reviewItem._id, adminNote);
      toast.success('Paid gift message approved!');
      setReviewItem(null);
      setAdminNote('');
      fetchGiftMessages();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to approve gift message');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!reviewItem) return;
    setActionLoading(true);
    try {
      await adminQuotesService.rejectQuote(reviewItem._id, adminNote);
      toast.success('Gift message rejected');
      setReviewItem(null);
      setAdminNote('');
      fetchGiftMessages();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reject gift message');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignTag = async () => {
    if (!assignItem || !tagCodeInput.trim()) {
      toast.error('Please enter a specific Physical QR Tag code.');
      return;
    }
    setAssignLoading(true);
    try {
      const res = await adminQuotesService.assignGiftToTag(assignItem._id, {
        tagCode: tagCodeInput.trim(),
      });
      toast.success(`Gift assigned to tag ${res?.data?.tagCode || tagCodeInput.trim()}!`);
      setAssignItem(null);
      setTagCodeInput('');
      fetchGiftMessages();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to assign gift to tag');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleCreateExternalGift = async (e) => {
    e.preventDefault();
    if (!extForm.productId || !extForm.fullName.trim() || !extForm.email.trim() || !extForm.giftMessage.trim()) {
      toast.error('Product, customer name, email, and gift message are required.');
      return;
    }
    setExtSubmitting(true);
    try {
      await adminQuotesService.createExternalGiftOrder({
        ...extForm,
        purchaseType: 'gift',
        country: 'US',
        quantity: Number(extForm.quantity) || 1,
      });
      toast.success(`${extForm.orderSource.toUpperCase()} paid gift order added to approval queue!`);
      setShowExternalModal(false);
      setExtForm((prev) => ({
        ...prev,
        fullName: '',
        email: '',
        address: '',
        city: '',
        state: '',
        postalCode: '',
        giftMessage: '',
        giftSenderName: '',
      }));
      fetchGiftMessages();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create external gift order');
    } finally {
      setExtSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 space-y-5 overflow-x-hidden"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Gift className="h-5 w-5" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground truncate">
              Gift Messages
            </h1>
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-foreground-secondary max-w-2xl">
            Paid-only gift message approval &amp; physical QR tag assignment (Website, Etsy, TikTok). Separate from regular quotes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchGiftMessages}
            className="h-9 px-3.5 rounded-xl gap-1.5 border-border bg-card text-xs font-medium cursor-pointer flex-1 sm:flex-none"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setShowExternalModal(true)}
            className="h-9 px-4 rounded-xl gap-1.5 bg-amber-500 hover:bg-amber-600 text-black text-xs font-semibold cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Etsy / TikTok Gift
          </Button>
        </div>
      </div>

      {/* Paid-Only Policy Banner */}
      <div className="flex items-start sm:items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-700 dark:text-emerald-300">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
        <span className="min-w-0 break-words">
          <strong>Paid-Only Enforcement Active:</strong> Only gift orders with confirmed{' '}
          <code className="px-1 py-0.5 rounded bg-emerald-500/15 font-mono text-[11px]">paid</code>{' '}
          status appear here. Unpaid, pending, and failed-payment orders are strictly excluded on the backend.
        </span>
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="p-3.5 sm:p-4 rounded-2xl border border-border/70 bg-card">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 min-w-0">
            <AdminSearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search gift message or sender..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:col-span-6 gap-3">
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-full h-10 rounded-xl">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={orderSource} onValueChange={(v) => { setOrderSource(v); setPage(1); }}>
              <SelectTrigger className="w-full h-10 rounded-xl">
                <SelectValue placeholder="Filter by source" />
              </SelectTrigger>
              <SelectContent>
                {SOURCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Gift Messages List */}
      <Card className="p-0 rounded-2xl border border-border/70 bg-card overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-muted/60" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 sm:p-12 text-center">
            <Gift className="mx-auto h-10 w-10 text-foreground-tertiary/50 mb-3" />
            <p className="text-sm font-semibold text-foreground">No paid gift messages found</p>
            <p className="mt-1 text-xs text-foreground-secondary max-w-md mx-auto">
              Paid gift orders from Website, Etsy, and TikTok will appear here for approval and QR tag assignment.
            </p>
          </div>
        ) : (
          <>
            {(selectedPendingIds.length > 0 || selectedApprovedIds.length > 0) && (
              <div className="px-4 sm:px-5 py-3 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-foreground">
                  {selectedPendingIds.length > 0 && `${selectedPendingIds.length} pending selected`}
                  {selectedPendingIds.length > 0 && selectedApprovedIds.length > 0 && ' · '}
                  {selectedApprovedIds.length > 0 && `${selectedApprovedIds.length} approved selected`}
                </span>
                <div className="flex items-center gap-2">
                  {selectedPendingIds.length > 0 && (
                    <Button
                      size="sm"
                      disabled={bulkApproving}
                      onClick={handleBulkApprove}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {bulkApproving ? 'Approving...' : `Approve Selected (${selectedPendingIds.length})`}
                    </Button>
                  )}
                  {selectedApprovedIds.length > 0 && (
                    <Button
                      size="sm"
                      onClick={() => setShowBulkAssignModal(true)}
                      className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Bulk Assign Tags ({selectedApprovedIds.length})
                    </Button>
                  )}
                </div>
              </div>
            )}
          <div className="divide-y divide-border/60">
            {items.map((item) => {
              const order = item.order || {};
              const source = (order.orderSource || 'website').toLowerCase();
              const isAssigned = item.assignmentStatus === 'assigned' || Boolean(item.assignedTag);
              const assignedTagCodes = [
                ...(item.assignedTag?.tagCode ? [item.assignedTag.tagCode] : []),
                ...(order.assignedTags || []).map((t) => t?.tag?.tagCode).filter(Boolean),
                ...(order.assignedTag?.tagCode ? [order.assignedTag.tagCode] : []),
              ];
              const uniqueTagCodes = Array.from(new Set(assignedTagCodes));

              return (
                <div
                  key={item._id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 hover:bg-muted/20 transition-colors"
                >
                  {/* Selection checkbox for bulk approve / bulk assign */}
                  {(item.status === 'pending' || (item.status === 'approved' && !isAssigned)) && (
                    <input
                      type="checkbox"
                      aria-label="Select gift"
                      checked={
                        item.status === 'pending'
                          ? selectedPendingIds.includes(item._id)
                          : selectedApprovedIds.includes(item._id)
                      }
                      onChange={() =>
                        item.status === 'pending'
                          ? togglePendingSelect(item._id)
                          : toggleApprovedSelect(item._id)
                      }
                      className="mt-1 h-4 w-4 rounded border-border accent-emerald-600 cursor-pointer shrink-0"
                    />
                  )}
                  {/* Left: Status & Metadata + Message Information */}
                  <div className="min-w-0 flex-1 space-y-3">
                    {/* Status & Metadata Badges */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Paid
                      </span>
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[item.status] || STATUS_BADGE.pending}`}>
                        {item.status}
                      </span>
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${SOURCE_BADGE[source] || SOURCE_BADGE.website}`}>
                        {source}
                      </span>
                      {uniqueTagCodes.map((code) => (
                        <span
                          key={code}
                          className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-mono font-medium text-amber-700 dark:text-amber-300 max-w-full break-all"
                        >
                          <Tag className="h-3 w-3 shrink-0" />
                          <span>{code}</span>
                        </span>
                      ))}
                    </div>

                    {/* Message Text */}
                    <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-foreground italic break-words">
                      &ldquo;{item.text}&rdquo;
                    </p>

                    {/* Sender & Recipient / Order Info */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-secondary">
                      <span className="break-words">
                        <strong className="font-medium text-foreground/80">From:</strong>{' '}
                        {item.author ? item.author : '(Optional — not provided)'}
                      </span>
                      {order.shippingAddress?.fullName && (
                        <span className="break-words">
                          <strong className="font-medium text-foreground/80">Recipient / Order:</strong>{' '}
                          {order.shippingAddress.fullName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  {(item.status === 'pending' || item.status === 'approved' || item.status === 'rejected') && (
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-border/50 lg:min-w-[168px] lg:justify-end">
                      {item.status === 'pending' && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setReviewItem(item);
                            setAdminNote('');
                          }}
                          className="h-9 px-4 rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer w-full sm:w-auto"
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          Review
                        </Button>
                      )}
                      {item.status === 'approved' && !isAssigned && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setAssignItem(item);
                            setTagCodeInput('');
                          }}
                          className="h-9 px-3.5 rounded-xl gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-semibold cursor-pointer w-full sm:w-auto whitespace-nowrap"
                        >
                          <Tag className="h-3.5 w-3.5" />
                          Assign to QR Tag
                        </Button>
                      )}
                      {item.status === 'rejected' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setReviseItem(item);
                              setReviseText(item.text || '');
                              setReviseNote('');
                            }}
                            className="h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer"
                          >
                            Revise
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCancelRejected(item)}
                            className="h-9 px-3 rounded-xl border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer"
                          >
                            Cancel Gift
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          </>
        )}
      </Card>

      {meta.totalPage > 1 && (
        <Pagination
          currentPage={page}
          totalPages={meta.totalPage}
          onPageChange={setPage}
        />
      )}

      {/* Approve / Reject Dialog */}
      <Dialog open={Boolean(reviewItem)} onOpenChange={(o) => !o && setReviewItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Paid Gift Message</DialogTitle>
          </DialogHeader>
          {reviewItem && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <p className="text-sm italic text-foreground">&ldquo;{reviewItem.text}&rdquo;</p>
                {reviewItem.author && (
                  <p className="mt-1.5 text-xs text-foreground-secondary">From: {reviewItem.author}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground-secondary mb-1">
                  Admin Note (Optional)
                </label>
                <Textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Optional moderation note..."
                  rows={2}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={actionLoading}
              className="gap-1.5 cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </Button>
            <Button
              onClick={handleApprove}
              disabled={actionLoading}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <CheckCircle className="h-4 w-4" />
              Approve Gift
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Gift to Specific Physical QR Tag Dialog */}
      <Dialog open={Boolean(assignItem)} onOpenChange={(o) => !o && setAssignItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Gift Message to Physical QR Tag</DialogTitle>
          </DialogHeader>
          {assignItem && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-xs italic text-foreground">&ldquo;{assignItem.text}&rdquo;</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground-secondary mb-1">
                  Physical QR Tag Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={tagCodeInput}
                  onChange={(e) => setTagCodeInput(e.target.value)}
                  placeholder="e.g. TAG-2026-0001"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
                <p className="mt-1.5 text-[11px] text-foreground-secondary">
                  Assigns this specific gift message to the exact QR tag without overwriting any previously assigned gift on another tag.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignItem(null)} className="cursor-pointer">
              Cancel
            </Button>
            <Button
              onClick={handleAssignTag}
              disabled={assignLoading}
              className="gap-1.5 bg-amber-500 hover:bg-amber-600 text-black font-semibold cursor-pointer"
            >
              <Tag className="h-4 w-4" />
              {assignLoading ? 'Assigning...' : 'Assign to Tag'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Etsy / TikTok Paid Gift Order Dialog */}
      <Dialog open={showExternalModal} onOpenChange={setShowExternalModal}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Etsy / TikTok Paid Gift Order</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateExternalGift} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Order Source</label>
                <Select
                  value={extForm.orderSource}
                  onValueChange={(v) => setExtForm((prev) => ({ ...prev, orderSource: v }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="etsy">Etsy</SelectItem>
                    <SelectItem value="tiktok">TikTok</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Product</label>
                <Select
                  value={extForm.productId}
                  onValueChange={(v) => setExtForm((prev) => ({ ...prev, productId: v }))}
                >
                  <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p._id} value={p._id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={extForm.fullName}
                  onChange={(e) => setExtForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={extForm.email}
                  onChange={(e) => setExtForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">USA Street Address *</label>
              <input
                type="text"
                required
                value={extForm.address}
                onChange={(e) => setExtForm((p) => ({ ...p, address: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="City"
                value={extForm.city}
                onChange={(e) => setExtForm((p) => ({ ...p, city: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={extForm.state}
                onChange={(e) => setExtForm((p) => ({ ...p, state: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="ZIP"
                value={extForm.postalCode}
                onChange={(e) => setExtForm((p) => ({ ...p, postalCode: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Gift Message *</label>
              <Textarea
                required
                rows={3}
                maxLength={500}
                value={extForm.giftMessage}
                onChange={(e) => setExtForm((p) => ({ ...p, giftMessage: e.target.value }))}
                placeholder="Enter the customer's Etsy / TikTok gift message..."
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">From (Optional)</label>
              <input
                type="text"
                maxLength={100}
                value={extForm.giftSenderName}
                onChange={(e) => setExtForm((p) => ({ ...p, giftSenderName: e.target.value }))}
                placeholder="Optional sender name"
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowExternalModal(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={extSubmitting}
                className="bg-amber-500 hover:bg-amber-600 text-black font-semibold cursor-pointer"
              >
                {extSubmitting ? 'Saving...' : 'Create Paid Gift Order'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Revise Rejected Gift Modal */}
      <Dialog open={Boolean(reviseItem)} onOpenChange={(open) => !open && setReviseItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Revise Rejected Gift Message</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-foreground-secondary">
              Editing this message preserves the prior rejection history and returns the gift to pending review for fresh approval.
            </p>
            <Textarea
              value={reviseText}
              onChange={(e) => setReviseText(e.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Updated gift message..."
            />
            <Textarea
              value={reviseNote}
              onChange={(e) => setReviseNote(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Optional revision note (e.g. confirmed with buyer)..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviseItem(null)}>
              Cancel
            </Button>
            <Button
              disabled={reviseSubmitting || !reviseText.trim()}
              onClick={handleReviseSubmit}
              className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              {reviseSubmitting ? 'Saving...' : 'Save & Return to Pending'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Controlled Bulk QR Tag Assignment Modal */}
      {showBulkAssignModal && (
        <BulkAssignTagsModal
          gifts={items.filter((i) => selectedApprovedIds.includes(i._id))}
          onClose={() => setShowBulkAssignModal(false)}
          onCompleted={() => {
            setSelectedApprovedIds([]);
            fetchGiftMessages();
          }}
        />
      )}
    </motion.div>
  );
}
