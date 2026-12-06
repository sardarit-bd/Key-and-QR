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
import api from '@/lib/api';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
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
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Gift className="h-6 w-6 text-amber-500" />
            Gift Messages
          </h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            Paid-only gift message approval &amp; physical QR tag assignment (Website, Etsy, TikTok). Separate from regular quotes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchGiftMessages}
            className="gap-1.5 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setShowExternalModal(true)}
            className="gap-1.5 bg-amber-500 hover:bg-amber-600 text-black font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Etsy / TikTok Gift
          </Button>
        </div>
      </div>

      {/* Paid-Only Policy Banner */}
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>
          <strong>Paid-Only Enforcement Active:</strong> Only gift orders with confirmed <code>paid</code> status appear here. Unpaid, pending, and failed-payment orders are strictly excluded on the backend.
        </span>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <AdminSearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search gift message or sender..."
          />
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={orderSource} onValueChange={(v) => { setOrderSource(v); setPage(1); }}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by source" />
            </SelectTrigger>
            <SelectContent>
              {SOURCE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Gift Messages List */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-foreground-secondary">Loading paid gift messages...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Gift className="mx-auto h-10 w-10 text-foreground-tertiary/50 mb-3" />
            <p className="text-sm font-medium text-foreground">No paid gift messages found</p>
            <p className="mt-1 text-xs text-foreground-secondary">
              Paid gift orders from Website, Etsy, and TikTok will appear here for approval and QR tag assignment.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => {
              const order = item.order || {};
              const source = (order.orderSource || 'website').toLowerCase();
              const assignedTagCodes = [
                ...(order.assignedTags || []).map((t) => t?.tag?.tagCode).filter(Boolean),
                ...(order.assignedTag?.tagCode ? [order.assignedTag.tagCode] : []),
              ];
              const uniqueTagCodes = Array.from(new Set(assignedTagCodes));

              return (
                <div key={item._id} className="p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[item.status] || STATUS_BADGE.pending}`}>
                        {item.status}
                      </span>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase ${SOURCE_BADGE[source] || SOURCE_BADGE.website}`}>
                        {source}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Paid
                      </span>
                      {uniqueTagCodes.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          <Tag className="h-3 w-3" />
                          {uniqueTagCodes.join(', ')}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-medium text-foreground italic">
                      &ldquo;{item.text}&rdquo;
                    </p>

                    <p className="text-xs text-foreground-secondary">
                      {item.author ? `From: ${item.author}` : 'From: (Optional — not provided)'}
                      {order.shippingAddress?.fullName ? ` · Recipient/Order: ${order.shippingAddress.fullName}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.status === 'pending' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setReviewItem(item);
                          setAdminNote('');
                        }}
                        className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        Review
                      </Button>
                    )}
                    {item.status === 'approved' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setAssignItem(item);
                          setTagCodeInput('');
                        }}
                        className="gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                      >
                        <Tag className="h-3.5 w-3.5" />
                        Assign to QR Tag
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Etsy / TikTok Paid Gift Order</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateExternalGift} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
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

            <div className="grid grid-cols-2 gap-3">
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

            <div className="grid grid-cols-3 gap-2">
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
    </motion.div>
  );
}
