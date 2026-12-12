'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { adminQuotesService } from '@/services/dashboard-service/admin-quotes.service';
import { CheckCircle, AlertTriangle, Loader2, Tag, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function BulkAssignTagsModal({ gifts = [], onClose, onCompleted }) {
  const [availableTags, setAvailableTags] = useState([]);
  const [loadingTags, setLoadingTags] = useState(true);
  const [selectedTagByGift, setSelectedTagByGift] = useState({});
  const [previewRows, setPreviewRows] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    adminQuotesService
      .getAvailableTags({ limit: 100 })
      .then((res) => {
        if (!active) return;
        const list = res?.data?.tags || res?.data?.items || res?.data || [];
        setAvailableTags(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) toast.error('Failed to load available QR tags');
      })
      .finally(() => {
        if (active) setLoadingTags(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedTagIds = new Set(Object.values(selectedTagByGift).filter(Boolean));
  const allMatched = gifts.length > 0 && gifts.every((g) => Boolean(selectedTagByGift[g._id]));

  const buildAssignments = () =>
    gifts.map((g) => ({
      giftId: g._id,
      tagId: selectedTagByGift[g._id],
    }));

  const handlePreview = async () => {
    if (!allMatched) return;
    setSubmitting(true);
    try {
      const res = await adminQuotesService.bulkAssignTags({
        assignments: buildAssignments(),
        dryRun: true,
      });
      setPreviewRows(res?.data?.preview || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to generate mapping preview');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const res = await adminQuotesService.bulkAssignTags({
        assignments: buildAssignments(),
        dryRun: false,
      });
      const data = res?.data || {};
      setResult(data);
      const okCount = data.succeeded?.length || 0;
      const failCount = data.failed?.length || 0;
      if (okCount > 0 && failCount === 0) {
        toast.success(`Assigned ${okCount} QR tag(s) successfully`);
      } else if (okCount > 0 && failCount > 0) {
        toast.error(`Assigned ${okCount}, failed ${failCount} — see details`);
      } else {
        toast.error(`Assignment failed for ${failCount} item(s)`);
      }
      if (onCompleted) onCompleted(data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk tag assignment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-background shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-amber-500" />
            <h3 className="text-base font-semibold text-foreground">
              Bulk Assign QR Tags ({gifts.length} Approved Gift{gifts.length === 1 ? '' : 's'})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-foreground-secondary hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {result ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle className="h-4 w-4" />
                Succeeded: {result.succeeded?.length || 0}
              </div>
              {result.failed?.length > 0 && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Failed ({result.failed.length})
                  </div>
                  {result.failed.map((f, idx) => (
                    <p key={idx} className="text-xs text-foreground-secondary">
                      Gift {f.giftId.slice(-6)}: {f.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ) : previewRows ? (
            <div className="space-y-3">
              <p className="text-xs text-foreground-secondary">
                Verify the exact 1:1 Gift-to-Tag mapping below before confirming.
              </p>
              <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                {previewRows.map((row) => (
                  <div
                    key={row.giftId}
                    className="p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {row.recipientName ? `For ${row.recipientName}: ` : ''}
                        &ldquo;{row.messagePreview}&rdquo;
                      </p>
                      <p className="text-foreground-secondary">
                        Order: {row.orderNumber || 'N/A'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {row.tagCode || row.tagId}
                      </span>
                      {row.eligible ? (
                        <p className="text-emerald-600 dark:text-emerald-400 font-medium">Ready</p>
                      ) : (
                        <p className="text-rose-600 dark:text-rose-400 font-medium">
                          {row.conflictReason}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : loadingTags ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-foreground-secondary">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading available physical QR tags...
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-foreground-secondary">
                Select one unique available QR Tag for each approved gift. Duplicate selection is prevented automatically.
              </p>
              {gifts.map((gift, idx) => {
                const currentTagId = selectedTagByGift[gift._id] || '';
                return (
                  <div
                    key={gift._id}
                    className="rounded-xl border border-border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">
                        #{idx + 1} {gift.recipientName ? `— For ${gift.recipientName}` : ''}
                      </p>
                      <p className="text-xs text-foreground-secondary italic truncate">
                        &ldquo;{gift.text}&rdquo;
                      </p>
                    </div>
                    <select
                      value={currentTagId}
                      onChange={(e) =>
                        setSelectedTagByGift((prev) => ({
                          ...prev,
                          [gift._id]: e.target.value,
                        }))
                      }
                      className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs font-mono text-foreground min-w-[200px]"
                    >
                      <option value="">Select available QR Tag...</option>
                      {availableTags.map((tag) => {
                        const takenByOther =
                          selectedTagIds.has(tag._id) && currentTagId !== tag._id;
                        return (
                          <option key={tag._id} value={tag._id} disabled={takenByOther}>
                            {tag.tagCode} {takenByOther ? '(selected)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
          {result ? (
            <Button size="sm" onClick={onClose} className="cursor-pointer">
              Done
            </Button>
          ) : previewRows ? (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPreviewRows(null)}
                disabled={submitting}
                className="cursor-pointer"
              >
                Back
              </Button>
              <Button
                size="sm"
                onClick={handleConfirm}
                disabled={submitting || previewRows.some((r) => !r.eligible)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                {submitting ? 'Assigning...' : 'Confirm Assignment'}
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={onClose}
                disabled={submitting}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handlePreview}
                disabled={!allMatched || submitting}
                className="bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
              >
                {submitting ? 'Validating...' : 'Preview Mapping'}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
