'use client';

import {
  Gift,
  User,
  Tag,
  ShoppingBag,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const STATUS_STYLE = {
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
  cancelled: 'bg-neutral-500/10 text-neutral-500 dark:text-neutral-400 border-neutral-500/20',
};

export default function GiftMessageDetailModal({
  open,
  onOpenChange,
  item,
  onReview,
  onAssign,
  onRevise,
}) {
  if (!item) return null;

  const isManual = item.source === 'manual' && !item.order;
  const order = item.order || null;
  const isAssigned = item.assignmentStatus === 'assigned' || Boolean(item.assignedTag);
  const senderName = item.giftSenderName || item.author || order?.giftSenderName || null;
  const recipientName = item.recipientName || order?.shippingAddress?.fullName || null;
  const auditHistory = Array.isArray(item.auditHistory) ? item.auditHistory : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-24px)] sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border rounded-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="text-lg font-bold text-foreground">
              Gift Message Details
            </DialogTitle>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                STATUS_STYLE[item.status] || STATUS_STYLE.pending
              }`}
            >
              {item.status}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                isManual
                  ? 'border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300'
                  : 'border-blue-500/25 bg-blue-500/10 text-blue-600 dark:text-blue-400'
              }`}
            >
              {isManual ? 'Manual Gift' : `Order · ${(order?.orderSource || 'website').toUpperCase()}`}
            </span>
          </div>
          <DialogDescription className="text-xs text-foreground-secondary">
            Created {formatDateTime(item.createdAt)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* 1. Gift Message */}
          <section className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
              <Gift className="h-3.5 w-3.5 text-primary" />
              <span>Gift Message</span>
            </h4>
            <p className="text-sm sm:text-base font-medium text-foreground italic leading-relaxed break-words">
              &ldquo;{item.text}&rdquo;
            </p>
            {item.status === 'rejected' && item.rejectionReason && (
              <div className="mt-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Rejection Reason:</strong> {item.rejectionReason}
                </span>
              </div>
            )}
          </section>

          {/* 2. Sender & Recipient */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <section className="rounded-xl border border-border/70 bg-muted/10 p-3.5 space-y-1">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                <span>Sender</span>
              </h4>
              <p className="text-sm font-semibold text-foreground">
                {senderName || 'Not provided'}
              </p>
              {(item.senderEmail || item.user?.email) && (
                <p className="text-xs text-foreground-secondary truncate">
                  {item.senderEmail || item.user?.email}
                </p>
              )}
            </section>

            <section className="rounded-xl border border-border/70 bg-muted/10 p-3.5 space-y-1">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                <span>Recipient</span>
              </h4>
              <p className="text-sm font-semibold text-foreground">
                {recipientName || 'Not provided'}
              </p>
              {item.recipientEmail && (
                <p className="text-xs text-foreground-secondary truncate">
                  {item.recipientEmail}
                </p>
              )}
            </section>
          </div>

          {/* 3. Order Information (Order-linked gifts ONLY) */}
          {!isManual && order && (
            <section className="rounded-xl border border-border/70 bg-muted/10 p-3.5 space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Order Information</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-foreground-secondary block">Order Number</span>
                  <span className="font-mono font-semibold text-foreground">
                    #{order.orderNumber || String(order._id || '').slice(-8).toUpperCase()}
                  </span>
                </div>
                <div>
                  <span className="text-foreground-secondary block">Source</span>
                  <span className="font-semibold uppercase text-foreground">
                    {order.orderSource || 'website'}
                  </span>
                </div>
                <div>
                  <span className="text-foreground-secondary block">Payment</span>
                  <span className="font-semibold capitalize text-emerald-600 dark:text-emerald-400">
                    {order.paymentStatus || 'paid'}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* 4. Assignment Information */}
          <section className="rounded-xl border border-border/70 bg-muted/10 p-3.5 space-y-1.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" />
              <span>Assignment Information</span>
            </h4>
            {isAssigned ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  <Tag className="h-3 w-3" />
                  {item.assignedTag?.tagCode || 'Assigned Tag'}
                </span>
                {item.assignedAt && (
                  <span className="text-foreground-secondary">
                    Assigned {formatDateTime(item.assignedAt)}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs text-foreground-secondary">
                {item.status === 'approved'
                  ? 'Approved and ready to be assigned to a physical QR Tag.'
                  : item.status === 'rejected'
                  ? 'Rejected gifts cannot be assigned until revised and approved.'
                  : 'Not yet assigned to a physical QR Tag.'}
              </p>
            )}
          </section>

          {/* 5. Approval & Audit History */}
          {auditHistory.length > 0 && (
            <section className="rounded-xl border border-border/70 bg-muted/10 p-3.5 space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                <span>Approval & Audit History</span>
              </h4>
              <div className="space-y-2">
                {auditHistory.map((entry, idx) => (
                  <div
                    key={`${entry.action}-${idx}`}
                    className="flex items-start justify-between gap-2 text-xs border-b last:border-b-0 border-border/40 pb-1.5 last:pb-0"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold capitalize text-foreground">
                        {String(entry.action || '').replace(/_/g, ' ')}
                      </span>
                      {entry.note && (
                        <p className="text-foreground-secondary mt-0.5 break-words">{entry.note}</p>
                      )}
                    </div>
                    <span className="text-[11px] text-foreground-secondary shrink-0">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="cursor-pointer"
          >
            Close
          </Button>
          {item.status === 'pending' && onReview && (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onReview(item);
              }}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <CheckCircle className="h-4 w-4" />
              Review
            </Button>
          )}
          {item.status === 'approved' && !isAssigned && onAssign && (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onAssign(item);
              }}
              className="gap-1.5 cursor-pointer"
            >
              <Tag className="h-4 w-4" />
              Assign to QR Tag
            </Button>
          )}
          {item.status === 'rejected' && onRevise && (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onRevise(item);
              }}
              className="gap-1.5 cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
              Revise & Resubmit
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
