'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShoppingBag,
  Gift,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Tag,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '@/components/dashboard/user/dashboard/Card';
import { Button } from '@/components/ui/button';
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
import AssignQrTagModal from './AssignQrTagModal';
import {
  computeGiftOrderStats,
  shouldMountBulkAssignModal,
} from './giftOrderStats.utils';

const STATUS_BADGE = {
  pending: 'bg-warning-subtle text-warning border-warning-border',
  approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-foreground-tertiary border-border',
};

const SOURCE_BADGE = {
  website: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  etsy: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  tiktok: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
  manual: 'bg-muted text-foreground-secondary border-border',
};

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export default function AdminGiftOrderDetailsPage({ orderId }) {
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);

  const [reviewItem, setReviewItem] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [assignItem, setAssignItem] = useState(null);
  const [tagCodeInput, setTagCodeInput] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  const [reviseItem, setReviseItem] = useState(null);
  const [reviseText, setReviseText] = useState('');
  const [reviseNote, setReviseNote] = useState('');
  const [reviseSubmitting, setReviseSubmitting] = useState(false);

  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [bulkApproving, setBulkApproving] = useState(false);

  const fetchOrderGroup = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const res = await adminQuotesService.getGroupedGifts({
        status: 'all',
        assignmentStatus: 'all',
        orderSource: 'all',
        page: 1,
        limit: 100,
      });
      const groups = res?.data?.groups || [];
      const isManualParam = String(orderId).startsWith('manual-');
      const targetManualId = isManualParam ? String(orderId).replace(/^manual-/, '') : null;

      const matched = groups.find((g) => {
        if (isManualParam) {
          return g.isManual && (g.gifts || []).some((item) => String(item._id) === targetManualId);
        }
        return String(g.order?._id) === String(orderId) || String(g.order?.orderNumber) === String(orderId);
      });

      setGroup(matched || null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load order gift messages');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrderGroup();
  }, [fetchOrderGroup]);

  const gifts = useMemo(() => {
    const raw = group?.gifts || [];
    return [...raw].sort(
      (a, b) => new Date(b.createdAt || b.updatedAt || 0).getTime() - new Date(a.createdAt || a.updatedAt || 0).getTime()
    );
  }, [group]);

  const stats = useMemo(() => computeGiftOrderStats(gifts), [gifts]);

  const handleBulkApprove = async () => {
    if (stats.pendingGiftIds.length === 0 || bulkApproving) return;
    setBulkApproving(true);
    try {
      const res = await adminQuotesService.bulkApproveGifts({
        giftIds: stats.pendingGiftIds,
      });
      const data = res?.data || {};
      const ok = data.succeeded?.length || 0;
      const fail = data.failed?.length || 0;
      if (ok > 0) toast.success(`Approved ${ok} gift message(s)`);
      if (fail > 0) toast.error(`${fail} gift(s) failed approval`);
      fetchOrderGroup();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk approval failed');
    } finally {
      setBulkApproving(false);
    }
  };

  const handleApprove = async () => {
    if (!reviewItem) return;
    setActionLoading(true);
    try {
      await adminQuotesService.approveQuote(reviewItem._id, adminNote);
      toast.success('Gift message approved!');
      setReviewItem(null);
      setAdminNote('');
      fetchOrderGroup();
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
      fetchOrderGroup();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reject gift message');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignTag = async () => {
    if (!assignItem || !tagCodeInput.trim()) {
      toast.error('Please enter a Physical QR Tag code.');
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
      fetchOrderGroup();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to assign gift to tag');
    } finally {
      setAssignLoading(false);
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
      fetchOrderGroup();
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
      toast.success('Rejected gift marked as cancelled');
      fetchOrderGroup();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to cancel gift');
    }
  };

  const isManual = Boolean(group?.isManual && !group?.order);
  const order = group?.order || {};
  const source = isManual ? 'manual' : (order.orderSource || 'website').toLowerCase();
  const orderTitle = isManual
    ? 'Manual Gift'
    : `Order #${order.orderNumber || String(order._id || orderId).slice(-8).toUpperCase()}`;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 pb-20 space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Link
            href="/dashboard/admin/gift-messages"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-secondary hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Gift Messages
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-muted border border-border flex items-center justify-center text-foreground-secondary">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold text-foreground font-mono">
                  {orderTitle}
                </h1>
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${SOURCE_BADGE[source] || SOURCE_BADGE.website}`}
                >
                  {source}
                </span>
              </div>
              {!isManual && order.shippingAddress?.fullName && (
                <p className="text-xs text-foreground-secondary mt-0.5">
                  Customer: {order.shippingAddress.fullName}
                </p>
              )}
            </div>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchOrderGroup}
          className="h-9 px-3 rounded-md gap-1.5 border-border bg-card text-xs font-medium cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-muted/60" />
            ))}
          </div>
          <div className="h-48 rounded-xl bg-muted/50" />
        </div>
      ) : !group ? (
        <Card className="p-10 rounded-xl border border-border bg-card text-center space-y-3">
          <Gift className="mx-auto h-10 w-10 text-foreground-tertiary/50" />
          <p className="text-sm font-semibold text-foreground">Order gift messages not found</p>
          <Link href="/dashboard/admin/gift-messages">
            <Button variant="outline" size="sm" className="rounded-md cursor-pointer">
              Return to Gift Messages
            </Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* Order Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Messages', value: stats.total, tone: 'text-foreground' },
              { label: 'Approved', value: stats.approved, tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Pending Review', value: stats.pending, tone: 'text-warning' },
              { label: 'Rejected', value: stats.rejected, tone: 'text-destructive' },
              { label: 'Assigned', value: stats.assigned, tone: 'text-foreground' },
              { label: 'Unassigned', value: stats.unassigned, tone: 'text-foreground-secondary' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-border/80 bg-card p-3.5 shadow-2xs">
                <p className="text-[10px] font-medium text-foreground-tertiary uppercase tracking-wider">
                  {s.label}
                </p>
                <p className={`text-xl font-bold mt-1 tabular-nums ${s.tone}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* QR Assignment Section */}
          <Card className="p-4 sm:p-5 rounded-xl border border-border/80 bg-card shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Tag className="h-4 w-4 text-foreground-secondary" />
                  QR Tag Assignments
                </h2>
                <p className="text-xs text-foreground-secondary mt-0.5">
                  {stats.assigned} assigned &middot; {stats.unassigned} unassigned
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {stats.pendingGiftIds.length > 0 && (
                  <Button
                    size="sm"
                    disabled={bulkApproving}
                    onClick={handleBulkApprove}
                    className="h-8.5 px-3.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                    {bulkApproving
                      ? 'Approving...'
                      : `Bulk Approve Pending (${stats.pendingGiftIds.length})`}
                  </Button>
                )}
                {stats.unassignedApprovedGifts.length > 0 && (
                  <Button
                    size="sm"
                    onClick={() => setShowBulkAssignModal(true)}
                    className="h-8.5 px-3.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <Tag className="h-3.5 w-3.5 mr-1.5" />
                    Bulk Assign Approved ({stats.unassignedApprovedGifts.length})
                  </Button>
                )}
              </div>
            </div>

            {stats.assignedTagCodes.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {stats.assignedTagCodes.map((code) => (
                  <span
                    key={code}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-mono font-medium text-foreground"
                  >
                    <Tag className="h-3 w-3 text-foreground-secondary" />
                    {code}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-foreground-tertiary">No QR tags assigned to this order yet.</p>
            )}
          </Card>

          {/* Message Management Section */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Gift Messages ({gifts.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {gifts.map((item, idx) => {
                const isAssigned = item.assignmentStatus === 'assigned' || Boolean(item.assignedTag);
                const senderDisplay = item.giftSenderName || item.author || order?.giftSenderName || 'Not provided';
                const recipientDisplay = item.recipientName || order?.shippingAddress?.fullName || 'Not provided';
                const assignedTagCode = item.assignedTag?.tagCode || null;
                const hasActions =
                  item.status === 'pending' ||
                  (item.status === 'approved' && !isAssigned) ||
                  item.status === 'rejected';

                return (
                  <div
                    key={item._id}
                    className={`rounded-xl border p-4 shadow-2xs flex flex-col justify-between gap-3.5 min-w-0 ${
                      item.status === 'pending'
                        ? 'border-warning-border bg-warning-subtle/30'
                        : item.status === 'rejected'
                          ? 'border-destructive/40 bg-destructive/5'
                          : 'border-border/80 bg-card'
                    }`}
                  >
                    <div className="space-y-3 min-w-0">
                      {/* Card Header: Message # + Badges + Timestamp */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-foreground-secondary">
                            Message #{idx + 1}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[item.status] || STATUS_BADGE.pending}`}
                          >
                            {item.status === 'pending' ? 'Pending Review' : item.status}
                          </span>
                          {isAssigned && assignedTagCode ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-mono font-medium text-foreground">
                              <Tag className="h-3 w-3 text-foreground-secondary shrink-0" />
                              <span className="break-all">{assignedTagCode}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-foreground-tertiary">
                              Unassigned
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-foreground-tertiary">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>

                      {/* Complete Gift Message Content */}
                      <div className="rounded-lg border border-border/60 bg-background/70 p-3">
                        <p className="text-sm font-medium text-foreground leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                          &ldquo;{item.text}&rdquo;
                        </p>
                      </div>

                      {item.status === 'rejected' && item.rejectionReason && (
                        <div className="inline-flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-xs text-destructive">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span className="break-words">Rejected: {item.rejectionReason}</span>
                        </div>
                      )}

                      {/* Sender & Recipient */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-foreground-secondary">
                        <div className="min-w-0">
                          <span className="text-foreground-tertiary">Sender: </span>
                          <strong className="font-medium text-foreground break-words">{senderDisplay}</strong>
                        </div>
                        <div className="min-w-0">
                          <span className="text-foreground-tertiary">Recipient: </span>
                          <strong className="font-medium text-foreground break-words">{recipientDisplay}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Meaningful Status-Based Actions Only (No Redundant Details Button) */}
                    {hasActions && (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-border/50">
                        {item.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setReviewItem(item);
                              setAdminNote('');
                            }}
                            className="h-8 px-3 rounded-md gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                            Approve / Reject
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
                            className="h-8 px-3 rounded-md gap-1.5 text-xs font-medium cursor-pointer"
                          >
                            <Tag className="h-3.5 w-3.5" />
                            Assign QR Tag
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
                              className="h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer"
                            >
                              Revise
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCancelRejected(item)}
                              className="h-8 px-2.5 rounded-md border-destructive/40 text-destructive hover:bg-destructive/10 text-xs font-medium cursor-pointer"
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Review Dialog */}
      <Dialog open={Boolean(reviewItem)} onOpenChange={(o) => !o && setReviewItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Paid Gift Message</DialogTitle>
          </DialogHeader>
          {reviewItem && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <p className="text-sm italic text-foreground">&ldquo;{reviewItem.text}&rdquo;</p>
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
            <Button variant="destructive" onClick={handleReject} disabled={actionLoading} className="gap-1.5 cursor-pointer">
              <XCircle className="h-4 w-4" />
              Reject
            </Button>
            <Button onClick={handleApprove} disabled={actionLoading} className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">
              <CheckCircle className="h-4 w-4" />
              Approve Gift
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign QR Tag Dialog */}
      <AssignQrTagModal
        gift={assignItem}
        onClose={() => {
          setAssignItem(null);
          setTagCodeInput('');
        }}
        onAssigned={() => {
          setAssignItem(null);
          setTagCodeInput('');
          fetchOrderGroup();
        }}
      />

      {/* Revise Rejected Gift Dialog */}
      <Dialog open={Boolean(reviseItem)} onOpenChange={(o) => !o && setReviseItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revise Rejected Gift Message</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-foreground-secondary mb-1">Revised Message</label>
              <Textarea value={reviseText} onChange={(e) => setReviseText(e.target.value)} rows={3} />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground-secondary mb-1">Note (Optional)</label>
              <Textarea value={reviseNote} onChange={(e) => setReviseNote(e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setReviseItem(null)} disabled={reviseSubmitting} className="cursor-pointer">
              Cancel
            </Button>
            <Button onClick={handleReviseSubmit} disabled={reviseSubmitting || !reviseText.trim()} className="cursor-pointer">
              {reviseSubmitting ? 'Saving...' : 'Save Revision'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {shouldMountBulkAssignModal(showBulkAssignModal, stats.unassignedApprovedGifts) && (
        <BulkAssignTagsModal
          gifts={stats.unassignedApprovedGifts}
          onClose={() => setShowBulkAssignModal(false)}
          onCompleted={() => {
            setShowBulkAssignModal(false);
            fetchOrderGroup();
          }}
        />
      )}
    </div>
  );
}
