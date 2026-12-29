'use client';

import { motion } from 'framer-motion';
import { QrCode } from 'lucide-react';
import Card from '@/components/dashboard/user/dashboard/Card';
import ActionMenu from '../shared/ActionMenu';
import { getCategoryBadgeClass, getPrettyCategoryLabel } from '@/components/public/quote/category';

const STATUS_STYLES = {
  unused:    'bg-blue-500/10 text-blue-400 border-blue-500/20',
  assigned:  'bg-amber-500/10 text-amber-400 border-amber-500/20',
  activated: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  disabled:  'bg-red-500/10 text-red-400 border-red-500/20',
};

const STATUS_LABELS = {
  unused:    'Unused',
  assigned:  'Assigned',
  activated: 'Activated',
  disabled:  'Disabled',
};

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusKey(tag) {
  if (!tag.isActive) return 'disabled';
  if (tag.owner || tag.isActivated) return 'activated';
  if (tag.assignedOrderId || tag.assignedGiftId) return 'assigned';
  return 'unused';
}

function TagCard({ tag, isSelected = false, onToggleSelect, onShowQR, onToggleStatus, onResetToUnused, onDelete }) {
  const sk = getStatusKey(tag);
  const style = STATUS_STYLES[sk];
  const label = STATUS_LABELS[sk];
  const isDisabled = !tag.isActive;
  const isAssigned = !!(tag.owner || tag.assignedOrderId || tag.assignedGiftId || tag.isActivated);
  const canResetToUnused = !!(
    isAssigned ||
    isDisabled ||
    tag.personalMessage ||
    tag.assignedGiftId ||
    tag.defaultCategory ||
    tag.assignedQuote
  );

  const actions = [
    { label: 'Show QR Code', onClick: () => onShowQR(tag) },
    { separator: true },
    { label: isDisabled ? 'Enable Tag' : 'Disable Tag', onClick: () => onToggleStatus(tag), destructive: !isDisabled },
  ];

  if (onResetToUnused && canResetToUnused) {
    actions.push({ label: 'Reset to Unused', onClick: () => onResetToUnused(tag) });
  }

  if (!isAssigned) {
    actions.push(
      { separator: true },
      { label: 'Permanent Delete', onClick: () => onDelete(tag), destructive: true }
    );
  }

  const assignedQuote = tag.assignedQuote;
  const quoteCategory = assignedQuote?.category;

  return (
    <div
      className={`flex items-start gap-3 py-3 px-2 rounded-lg transition-colors ${
        isSelected ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/30'
      }`}
    >
      {onToggleSelect && (
        <div className="pt-2.5 flex-shrink-0">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(tag._id)}
            className="w-4 h-4 rounded border-border bg-background cursor-pointer accent-primary"
            aria-label={`Select tag ${tag.tagCode}`}
          />
        </div>
      )}
      <div className="w-10 h-10 rounded-md bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
        <QrCode size={18} className="text-indigo-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-foreground truncate">{tag.tagCode}</p>
            <p className="text-[10px] text-foreground-tertiary">ID: {tag._id?.slice(-6).toUpperCase()}</p>
          </div>
          <ActionMenu actions={actions} />
        </div>

        {/* Assigned Quote Information */}
        {assignedQuote ? (
          <div className="mt-2 p-2 rounded-lg bg-card border border-border/60">
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`text-[9px] px-1.5 py-0.2 rounded font-medium border ${getCategoryBadgeClass(quoteCategory)}`}>
                {getPrettyCategoryLabel(quoteCategory)}
              </span>
              <span className="text-[9px] text-indigo-400">
                {tag.assignmentType === 'user' ? '• User Quote' : '• Direct Tag Quote'}
              </span>
            </div>
            <p className="text-xs text-foreground line-clamp-1">
              "{assignedQuote.text || assignedQuote.title || 'Visual Quote'}"
            </p>
          </div>
        ) : tag.personalMessage ? (
          <div className="mt-2 p-2 rounded-lg bg-amber-500/5 border border-amber-500/20">
            <span className="text-[9px] text-amber-400 font-medium">Personal Message:</span>
            <p className="text-xs text-foreground-secondary line-clamp-1">"{tag.personalMessage}"</p>
          </div>
        ) : null}

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${style}`}>{label}</span>
          <span className="text-[10px] text-foreground-tertiary capitalize">{tag.subscriptionType || 'free'}</span>
          <span className="text-[10px] text-foreground-tertiary ml-auto">{formatDate(tag.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}

export default function TagMobileCards({
  tags = [],
  selectedIds = [],
  onToggleSelect,
  onSelectAll,
  onShowQR,
  onToggleStatus,
  onResetToUnused,
  onDelete,
}) {
  if (tags.length === 0) return null;

  const allSelected = tags.length > 0 && tags.every((t) => selectedIds.includes(t._id));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:hidden">
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <QrCode size={18} className="text-indigo-400" />
            All Tags
          </h2>
          {onSelectAll && (
            <label className="inline-flex items-center gap-1.5 text-xs text-foreground-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onSelectAll}
                className="w-3.5 h-3.5 rounded border-border bg-background cursor-pointer accent-primary"
                aria-label="Select all tags on this page"
              />
              <span>Select All</span>
            </label>
          )}
        </div>
        <div className="divide-y divide-border/50">
          {tags.map((tag, i) => (
            <motion.div key={tag._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
              <TagCard
                tag={tag}
                isSelected={selectedIds.includes(tag._id)}
                onToggleSelect={onToggleSelect}
                onShowQR={onShowQR}
                onToggleStatus={onToggleStatus}
                onResetToUnused={onResetToUnused}
                onDelete={onDelete}
              />
            </motion.div>
          ))}
        </div>
      </Card>
    </motion.div>
  );
}
