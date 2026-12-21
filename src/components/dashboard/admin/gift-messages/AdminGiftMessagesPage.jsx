'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Gift,
  CheckCircle,
  XCircle,
  Tag,
  Plus,
  RefreshCw,
  Eye,
  AlertTriangle,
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
import CreateManualGiftModal from './CreateManualGiftModal';
import GiftMessageDetailModal from './GiftMessageDetailModal';
import api from '@/lib/api';

const QUICK_FILTERS = [
  { id: 'all', label: 'All Messages', status: 'all', assignmentStatus: 'all' },
  { id: 'pending', label: 'Pending Review', status: 'pending', assignmentStatus: 'all' },
  { id: 'approved', label: 'Approved', status: 'approved', assignmentStatus: 'all' },
  { id: 'rejected', label: 'Rejected', status: 'rejected', assignmentStatus: 'all' },
  { id: 'assigned', label: 'Assigned', status: 'all', assignmentStatus: 'assigned' },
  { id: 'unassigned', label: 'Unassigned', status: 'all', assignmentStatus: 'unassigned' },
];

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
  const [groups, setGroups] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPage: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [assignmentStatus, setAssignmentStatus] = useState('all');
  const [activeFilterId, setActiveFilterId] = useState('all');
  const [orderSource, setOrderSource] = useState('all');
  const [page, setPage] = useState(1);

  // Manual Gift Creation & Detail Modals
  const [showManualModal, setShowManualModal] = useState(false);
  const [detailItem, setDetailItem] = useState(null);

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
    giftOption: 'same',
    fullName: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    giftMessage: '',
    giftSenderName: '',
    giftMessages: [],
  });
  const [extSubmitting, setExtSubmitting] = useState(false);

  const fetchGiftMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminQuotesService.getGroupedGifts({
        search,
        status,
        assignmentStatus,
        orderSource,
        page,
        limit: 10,
      });
      const fetchedGroups = res?.data?.groups || [];
      const pagination = res?.data?.pagination || {};
      setGroups(fetchedGroups);
      setItems(fetchedGroups.flatMap((g) => g.gifts || []));
      setMeta({
        page: pagination.page || page,
        totalPage: pagination.totalPages || 1,
        total: pagination.totalGifts || 0,
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load gift messages');
    } finally {
      setLoading(false);
    }
  }, [search, status, assignmentStatus, orderSource, page]);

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

  const handleExtQuantityChange = (rawVal) => {
    const qty = Math.min(20, Math.max(1, Number(rawVal) || 1));
    setExtForm((prev) => {
      const nextMsgs = Array.from({ length: qty }, (_, idx) => {
        const existing = prev.giftMessages[idx];
        return existing || { tagIndex: idx + 1, recipientName: '', message: '' };
      });
      return {
        ...prev,
        quantity: qty,
        giftOption: qty === 1 ? 'same' : prev.giftOption,
        giftMessages: nextMsgs,
      };
    });
  };

  const handleCreateExternalGift = async (e) => {
    e.preventDefault();
    const qty = Math.max(1, Number(extForm.quantity) || 1);
    const isDifferent = qty > 1 && extForm.giftOption === 'different';

    if (!extForm.productId || !extForm.fullName.trim() || !extForm.email.trim()) {
      toast.error('Product, customer name, and email are required.');
      return;
    }
    if (isDifferent) {
      const missing = extForm.giftMessages.slice(0, qty).some((m) => !m?.message?.trim());
      if (missing) {
        toast.error('Please enter a gift message for each recipient unit.');
        return;
      }
    } else if (!extForm.giftMessage.trim()) {
      toast.error('Gift message is required.');
      return;
    }

    setExtSubmitting(true);
    try {
      await adminQuotesService.createExternalGiftOrder({
        ...extForm,
        purchaseType: 'gift',
        country: 'US',
        quantity: qty,
        giftOption: isDifferent ? 'different' : 'same',
        giftMessages: isDifferent
          ? extForm.giftMessages.slice(0, qty).map((m, idx) => ({
              tagIndex: idx + 1,
              recipientName: m.recipientName?.trim() || null,
              message: m.message.trim(),
            }))
          : [],
      });
      toast.success(`${extForm.orderSource.toUpperCase()} paid gift order added to approval queue!`);
      setShowExternalModal(false);
      setExtForm((prev) => ({
        ...prev,
        quantity: 1,
        giftOption: 'same',
        fullName: '',
        email: '',
        address: '',
        city: '',
        state: '',
        postalCode: '',
        giftMessage: '',
        giftSenderName: '',
        giftMessages: [],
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full p-4 sm:p-6 lg:p-8 pb-20 space-y-5 font-sans"
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_FILTERS.map((tab) => {
            const active = activeFilterId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveFilterId(tab.id);
                  setStatus(tab.status);
                  setAssignmentStatus(tab.assignmentStatus);
                  setPage(1);
                }}
                className={`h-8.5 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                    : 'bg-card text-foreground-secondary border-border hover:text-foreground hover:bg-muted/50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchGiftMessages}
            className="h-9 px-3 rounded-md gap-1.5 border-border bg-card text-xs font-medium cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowExternalModal(true)}
            className="h-9 px-3.5 rounded-md gap-1.5 border-border bg-card text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Etsy / TikTok Order
          </Button>
          <Button
            size="sm"
            onClick={() => setShowManualModal(true)}
            className="h-9 px-4 rounded-md gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Create Gift Message
          </Button>
        </div>
      </div>

      {/* Search & Source Toolbar */}
      <Card className="p-3.5 sm:p-4 rounded-2xl border border-border/80 bg-card shadow-2xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-8 min-w-0">
            <AdminSearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search gift message, sender, recipient, order #, or tag code..."
            />
          </div>
          <div className="md:col-span-4">
            <Select value={orderSource} onValueChange={(v) => { setOrderSource(v); setPage(1); }}>
              <SelectTrigger className="w-full h-10 rounded-md">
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
                      className="h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {bulkApproving ? 'Approving...' : `Approve Selected (${selectedPendingIds.length})`}
                    </Button>
                  )}
                  {selectedApprovedIds.length > 0 && (
                    <Button
                      size="sm"
                      onClick={() => setShowBulkAssignModal(true)}
                      className="h-8 px-3 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Bulk Assign Tags ({selectedApprovedIds.length})
                    </Button>
                  )}
                </div>
              </div>
            )}
          <div className="divide-y divide-border/80">
            {groups.map((group) => {
              const isManualGroup = Boolean(group.isManual && !group.order);
              const groupOrder = group.order || {};
              const groupSource = isManualGroup
                ? 'manual'
                : (groupOrder.orderSource || 'website').toLowerCase();
              const summary = groupOrder.giftSummary || {};
              const totalGifts = summary.total || group.gifts?.length || 0;
              const approvedGifts = summary.approved || 0;
              const assignedGifts = summary.assigned || 0;

              return (
                <div key={isManualGroup ? `manual-${group.gifts?.[0]?._id}` : groupOrder._id} className="bg-background">
                  {/* Group header: Order-linked vs Manual Gift */}
                  {!isManualGroup && (
                    <div className="px-4 sm:px-5 py-2.5 bg-muted/30 border-b border-border/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-foreground">
                          Order #{groupOrder.orderNumber || String(groupOrder._id || '').slice(-8).toUpperCase()}
                        </span>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${SOURCE_BADGE[groupSource] || SOURCE_BADGE.website}`}>
                          {groupSource}
                        </span>
                        {groupOrder.shippingAddress?.fullName && (
                          <span className="text-foreground-secondary">
                            {groupOrder.shippingAddress.fullName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-medium text-foreground-secondary">
                        <span>Approved {approvedGifts}/{totalGifts}</span>
                        <span>·</span>
                        <span>Assigned {assignedGifts}/{totalGifts}</span>
                      </div>
                    </div>
                  )}

                  {/* Individual Gift Units */}
                  <div className="divide-y divide-border/50">
            {(group.gifts || []).map((item) => {
              const isManualItem = item.source === 'manual' && !item.order;
              const order = item.order || (isManualGroup ? null : groupOrder);
              const isAssigned = item.assignmentStatus === 'assigned' || Boolean(item.assignedTag);
              const senderDisplay = item.giftSenderName || item.author || order?.giftSenderName || 'Not provided';
              const recipientDisplay = item.recipientName || order?.shippingAddress?.fullName || 'Not provided';
              const assignedTagCode = item.assignedTag?.tagCode || null;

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
                  {/* Left: Clear Information Hierarchy */}
                  <div className="min-w-0 flex-1 space-y-2.5">
                    {/* Status, Origin & Assignment Row */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[item.status] || STATUS_BADGE.pending}`}>
                        {item.status === 'pending' ? 'Pending Review' : item.status}
                      </span>
                      {isManualItem ? (
                        <span className="inline-flex items-center rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                          Manual Gift
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          Order Linked
                        </span>
                      )}
                      {isAssigned && assignedTagCode ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-mono font-medium text-amber-700 dark:text-amber-300">
                          <Tag className="h-3 w-3 shrink-0" />
                          <span>{assignedTagCode}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-foreground-secondary">
                          Unassigned
                        </span>
                      )}
                    </div>

                    {/* Message Text */}
                    <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-foreground italic break-words">
                      &ldquo;{item.text}&rdquo;
                    </p>

                    {/* Rejection Reason Banner */}
                    {item.status === 'rejected' && item.rejectionReason && (
                      <div className="inline-flex items-center gap-1.5 rounded-md border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-xs text-red-600 dark:text-red-400">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Rejected: {item.rejectionReason}</span>
                      </div>
                    )}

                    {/* Sender → Recipient */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-secondary">
                      <span>
                        <strong className="font-medium text-foreground/80">From:</strong>{' '}
                        {senderDisplay}
                      </span>
                      <span>
                        <strong className="font-medium text-foreground/80">To:</strong>{' '}
                        {recipientDisplay}
                      </span>
                    </div>
                  </div>

                  {/* Right: Contextual Actions */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-border/50 lg:justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDetailItem(item)}
                      className="h-9 px-3 rounded-md gap-1.5 text-xs font-medium cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                    {item.status === 'pending' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setReviewItem(item);
                          setAdminNote('');
                        }}
                        className="h-9 px-4 rounded-md gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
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
                        className="h-9 px-3.5 rounded-md gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-semibold cursor-pointer whitespace-nowrap"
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
                          className="h-9 px-3 rounded-md text-xs font-semibold cursor-pointer"
                        >
                          Revise
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCancelRejected(item)}
                          className="h-9 px-3 rounded-md border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
                  </div>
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
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/30"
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
                  className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={extForm.email}
                  onChange={(e) => setExtForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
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
                className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="City"
                value={extForm.city}
                onChange={(e) => setExtForm((p) => ({ ...p, city: e.target.value }))}
                className="rounded-md border border-border bg-background px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={extForm.state}
                onChange={(e) => setExtForm((p) => ({ ...p, state: e.target.value }))}
                className="rounded-md border border-border bg-background px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="ZIP"
                value={extForm.postalCode}
                onChange={(e) => setExtForm((p) => ({ ...p, postalCode: e.target.value }))}
                className="rounded-md border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Quantity *</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={extForm.quantity}
                  onChange={(e) => handleExtQuantityChange(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                />
              </div>
              {Number(extForm.quantity) > 1 && (
                <div>
                  <label className="block text-xs font-medium mb-1">Gift Messages Mode</label>
                  <select
                    value={extForm.giftOption}
                    onChange={(e) => setExtForm((p) => ({ ...p, giftOption: e.target.value }))}
                    className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                  >
                    <option value="same">Same message for all units</option>
                    <option value="different">Different message per unit</option>
                  </select>
                </div>
              )}
            </div>

            {Number(extForm.quantity) > 1 && extForm.giftOption === 'different' ? (
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {Array.from({ length: Number(extForm.quantity) || 1 }, (_, idx) => {
                  const entry = extForm.giftMessages[idx] || { tagIndex: idx + 1, recipientName: '', message: '' };
                  return (
                    <div key={idx} className="rounded-lg border border-border p-2.5 space-y-2">
                      <p className="text-xs font-semibold text-foreground">Gift Unit #{idx + 1}</p>
                      <input
                        type="text"
                        maxLength={100}
                        placeholder="Recipient Name (optional)"
                        value={entry.recipientName || ''}
                        onChange={(e) =>
                          setExtForm((prev) => {
                            const copy = [...prev.giftMessages];
                            copy[idx] = { ...entry, recipientName: e.target.value };
                            return { ...prev, giftMessages: copy };
                          })
                        }
                        className="w-full rounded-md border border-border bg-background px-2.5 py-1 text-xs"
                      />
                      <Textarea
                        required
                        rows={2}
                        maxLength={500}
                        value={entry.message || ''}
                        onChange={(e) =>
                          setExtForm((prev) => {
                            const copy = [...prev.giftMessages];
                            copy[idx] = { ...entry, message: e.target.value };
                            return { ...prev, giftMessages: copy };
                          })
                        }
                        placeholder={`Gift message for unit #${idx + 1}...`}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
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
            )}

            <div>
              <label className="block text-xs font-medium mb-1">From (Optional)</label>
              <input
                type="text"
                maxLength={100}
                value={extForm.giftSenderName}
                onChange={(e) => setExtForm((p) => ({ ...p, giftSenderName: e.target.value }))}
                placeholder="Optional sender name"
                className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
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

      {/* Create Standalone Manual Gift Message Modal */}
      <CreateManualGiftModal
        open={showManualModal}
        onOpenChange={setShowManualModal}
        onCreated={fetchGiftMessages}
      />

      {/* Gift Message Details Modal */}
      <GiftMessageDetailModal
        open={Boolean(detailItem)}
        onOpenChange={(open) => {
          if (!open) setDetailItem(null);
        }}
        item={detailItem}
        onReview={(item) => {
          setReviewItem(item);
          setAdminNote('');
        }}
        onAssign={(item) => {
          setAssignItem(item);
          setTagCodeInput('');
        }}
        onRevise={(item) => {
          setReviseItem(item);
          setReviseText(item.text || '');
          setReviseNote('');
        }}
      />
    </motion.div>
  );
}
