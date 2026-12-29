'use client';

import { useState, useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Toaster } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { QrCode, Layers, Plus, Download, FileText, Trash2, X, Loader2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { getPublicTagUrl } from '@/utils/qr.utils';
import { useDebounce } from '@/hooks/search-with-debounce/useDebounce';
import Card from '@/components/dashboard/user/dashboard/Card';
import {
  useAdminTags,
  useAdminTagStats,
  useAdminTagBatches,
  useAdminTagActions,
  ADMIN_TAGS_KEYS,
} from '@/hooks/dashboard/useAdminTags';
import { adminTagsService } from '@/services/dashboard-service/admin-tags.service';
import { adminOrdersService } from '@/services/dashboard-service/admin-orders.service';
import TagsStatsCards from './TagsStatsCards';
import TagsFilters from './TagsFilters';
import TagsTable from './TagsTable';
import TagMobileCards from './TagMobileCards';
import dynamic from 'next/dynamic';
import TagBatchesList from './TagBatchesList';
import TagCreateDialog from './TagCreateDialog';
import AssignOrderModal from './AssignOrderModal';

const TagQRDialog = dynamic(() => import('./TagQRDialog'), { ssr: false });
const TagBatchGenerateDialog = dynamic(() => import('./TagBatchGenerateDialog'), { ssr: false });
import ConfirmDialog from '../shared/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';

const ITEMS_PER_PAGE = 50;

// Map frontend filter names to backend query params
function mapFilters({ search, batchId, status, page, limit }) {
  const filters = { page, limit };
  if (search) filters.search = search;
  if (batchId) filters.batchId = batchId;
  if (status && status !== 'all') filters.status = status;
  return filters;
}

export default function AdminTagsPage() {
  const queryClient = useQueryClient();

  // Tabs: 'all' | 'batches'
  const [activeTab, setActiveTab] = useState('all');

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [batchId, setBatchId] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  // Batch history state
  const [batchesPage, setBatchesPage] = useState(1);
  const [batchToDelete, setBatchToDelete] = useState(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [batchDeleteLoading, setBatchDeleteLoading] = useState(false);

  // Dialogs
  const [qrTag, setQrTag] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const [batchOpen, setBatchOpen] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [completedBatch, setCompletedBatch] = useState(null);

  const [assignTag, setAssignTag] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);

  const [downloadTag, setDownloadTag] = useState(null);

  // Delete confirmation
  const [tagToDelete, setTagToDelete] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Toggle status confirmation
  const [toggleTag, setToggleTag] = useState(null);
  const [toggleOpen, setToggleOpen] = useState(false);

  // Reset to unused confirmation
  const [tagToReset, setTagToReset] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);

  // Data
  const [limit, setLimit] = useState(ITEMS_PER_PAGE);
  const filters = mapFilters({ search: debouncedSearch, batchId, status, page, limit });
  const { data, isLoading, isFetching, isError, error, refetch } = useAdminTags(filters);
  const { data: statsData } = useAdminTagStats();
  const {
    data: batchesResponse,
    isLoading: batchesLoading,
    isError: batchesError,
    refetch: refetchBatches,
  } = useAdminTagBatches({ page: batchesPage, limit: 10, enabled: activeTab === 'batches' });
  const { createTag, updateTag, bulkGenerateTags, deleteTag: deleteTagMutation, resetTag: resetTagMutation } = useAdminTagActions();

  const tags = data?.data || [];
  const meta = data?.meta || { page: 1, totalPage: 0, total: 0 };
  const batchesData = batchesResponse || { data: [], meta: { page: 1, totalPage: 1, total: 0 } };

  // Trigger file download offscreen when downloadTag is set
  useEffect(() => {
    if (downloadTag) {
      const timer = setTimeout(() => {
        const canvas = document.querySelector('#hidden-qr-download canvas');
        if (canvas) {
          const link = document.createElement('a');
          link.download = `qr-${downloadTag.tagCode}.png`;
          link.href = canvas.toDataURL();
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
        setDownloadTag(null);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [downloadTag]);

  // Filter handlers
  const handleSearchChange = useCallback((v) => { setSearch(v); setPage(1); setSelectedIds([]); }, []);
  const handleStatusChange = useCallback((v) => { setStatus(v); setPage(1); setSelectedIds([]); }, []);

  // Selection state
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);
  const [bulkExportCsvLoading, setBulkExportCsvLoading] = useState(false);
  const [bulkExportZipLoading, setBulkExportZipLoading] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const handleToggleSelect = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedIds.length === tags.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(tags.map((t) => t._id));
    }
  }, [tags, selectedIds]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const handleExportSelectedCsv = useCallback(async () => {
    if (selectedIds.length === 0) return;
    setBulkExportCsvLoading(true);
    try {
      await adminTagsService.downloadSelectedCsv(selectedIds);
      toast.success(`Exported ${selectedIds.length} tags to CSV`);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to export CSV');
    } finally {
      setBulkExportCsvLoading(false);
    }
  }, [selectedIds]);

  const handleExportSelectedZip = useCallback(async () => {
    if (selectedIds.length === 0) return;
    setBulkExportZipLoading(true);
    try {
      toast.loading(`Generating ZIP for ${selectedIds.length} QR codes...`, { id: 'bulk-zip-download' });
      await adminTagsService.downloadSelectedZip(selectedIds);
      toast.success(`Exported ${selectedIds.length} QR codes to ZIP`, { id: 'bulk-zip-download' });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to export ZIP', { id: 'bulk-zip-download' });
    } finally {
      setBulkExportZipLoading(false);
    }
  }, [selectedIds]);

  const handleBulkDeleteConfirm = useCallback(async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleteLoading(true);
    try {
      const res = await adminTagsService.bulkDeleteTags(selectedIds);
      const data = res?.data || res;
      if (data.deleted > 0) {
        toast.success(`Successfully deleted ${data.deleted} tag(s)`);
      }
      if (data.failed > 0) {
        toast.error(`${data.failed} tag(s) could not be deleted (already assigned or claimed)`);
      }
      setBulkDeleteOpen(false);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.stats });
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.batchesAll() });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to delete tags');
    } finally {
      setBulkDeleteLoading(false);
    }
  }, [selectedIds, queryClient]);

  // QR & Download Actions
  const handleShowQR = useCallback((tag) => setQrTag(tag), []);
  const handleDownload = useCallback((tag) => setDownloadTag(tag), []);

  // Create
  const handleCreateSave = useCallback(async ({ tagCode, subscriptionType }) => {
    setCreateLoading(true);
    try {
      await createTag.mutateAsync({ tagCode, subscriptionType });
      toast.success(`Tag "${tagCode}" created successfully`);
      setCreateOpen(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to create tag');
    } finally {
      setCreateLoading(false);
    }
  }, [createTag]);

  // Batch generate
  const handleBatchGenerateSave = useCallback(async ({ quantity, prefix }) => {
    setBatchLoading(true);
    try {
      const response = await bulkGenerateTags.mutateAsync({ quantity, prefix });
      const batchData = response?.data || response;
      if (batchData?.status === 'completed' && batchData?.created === quantity) {
        setCompletedBatch(batchData);
        toast.success(`Batch generated exactly ${batchData.created} QR tags successfully`);
      } else {
        toast.error(
          `Batch generation incomplete: created ${batchData?.created ?? 0} of ${quantity} requested tags.`
        );
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to generate tags');
    } finally {
      setBatchLoading(false);
    }
  }, [bulkGenerateTags]);

  const handleDeleteBatchPrompt = useCallback((batch) => {
    setBatchToDelete(batch);
    setBatchDeleteOpen(true);
  }, []);

  const handleDeleteBatchConfirm = useCallback(async () => {
    if (!batchToDelete?.batchId) return;
    setBatchDeleteLoading(true);
    try {
      const res = await adminTagsService.deleteBatch(batchToDelete.batchId);
      const data = res?.data || res;
      toast.success(
        data.deleted > 0
          ? `Batch ${data.batchId} and ${data.deleted} tag(s) permanently deleted`
          : `Batch ${data.batchId} permanently deleted`
      );
      if (batchId === batchToDelete.batchId) {
        setBatchId('');
      }
      setBatchDeleteOpen(false);
      setBatchToDelete(null);
      if (batchesData.data.length === 1 && batchesPage > 1) {
        setBatchesPage((prev) => Math.max(1, prev - 1));
      }
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.stats });
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.batchesAll() });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to delete batch');
    } finally {
      setBatchDeleteLoading(false);
    }
  }, [batchToDelete, batchId, batchesData.data.length, batchesPage, queryClient]);

  const handleFilterByBatch = useCallback((selectedBatchId) => {
    setBatchId(selectedBatchId);
    setSearch('');
    setActiveTab('all');
    setPage(1);
    setSelectedIds([]);
  }, []);

  const handleDownloadCsv = useCallback(async (batchId) => {
    try {
      await adminTagsService.downloadBatchCsv(batchId);
      toast.success('CSV downloaded successfully');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to download CSV');
    }
  }, []);

  const handleDownloadZip = useCallback(async (batchId) => {
    try {
      toast.loading('Generating ZIP package, please wait...', { id: 'zip-download' });
      await adminTagsService.downloadBatchZip(batchId);
      toast.success('ZIP package downloaded successfully', { id: 'zip-download' });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to download ZIP', { id: 'zip-download' });
    }
  }, []);

  // Assignment
  const handleAssignToOrder = useCallback((tag) => {
    setAssignTag(tag);
    setAssignOpen(true);
  }, []);

  const handleAssignConfirm = useCallback(async (orderId) => {
    if (!assignTag) return;
    try {
      await adminOrdersService.addTagToOrder({ orderId, tagId: assignTag._id });
      toast.success(`Tag "${assignTag.tagCode}" assigned to order successfully`);
      setAssignOpen(false);
      setAssignTag(null);
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.lists() });
      queryClient.invalidateQueries({ queryKey: ADMIN_TAGS_KEYS.stats });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to assign tag');
      throw err;
    }
  }, [assignTag, queryClient]);

  // Toggle status (enable/disable)
  const handleToggleStatus = useCallback((tag) => {
    setToggleTag(tag);
    setToggleOpen(true);
  }, []);

  const handleToggleConfirm = useCallback(async () => {
    if (!toggleTag) return;
    const newActive = !toggleTag.isActive;
    try {
      await updateTag.mutateAsync({ id: toggleTag._id, payload: { isActive: newActive } });
      toast.success(newActive ? 'Tag enabled successfully' : 'Tag disabled successfully');
      setToggleOpen(false);
      setToggleTag(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update tag status');
    }
  }, [toggleTag, updateTag]);

  // Reset tag to unused (resellable state)
  const handleResetToUnused = useCallback((tag) => {
    setTagToReset(tag);
    setResetOpen(true);
  }, []);

  const handleResetConfirm = useCallback(async () => {
    if (!tagToReset) return;
    try {
      await resetTagMutation.mutateAsync(tagToReset._id);
      toast.success(`Tag "${tagToReset.tagCode}" reset to unused successfully`);
      setResetOpen(false);
      setTagToReset(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to reset tag to unused');
    }
  }, [tagToReset, resetTagMutation]);

  // Permanent Delete (Guardrailed for unassigned tags)
  const handleDelete = useCallback((tag) => {
    if (tag.isActivated || tag.owner || tag.assignedOrderId || tag.assignedGiftId) {
      toast.error('Assigned or activated tags cannot be deleted. You can disable them instead.', {
        duration: 4000,
        icon: '⚠️',
      });
      return;
    }
    setTagToDelete(tag);
    setDeleteOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!tagToDelete) return;
    setDeleteLoading(true);
    try {
      await deleteTagMutation.mutateAsync(tagToDelete._id);
      toast.success(`Tag "${tagToDelete.tagCode}" permanently deleted successfully`);
      setDeleteOpen(false);
      setTagToDelete(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to delete tag');
    } finally {
      setDeleteLoading(false);
    }
  }, [tagToDelete, deleteTagMutation]);

  // Error (only if initial load fails with no cached data)
  if (isError && tags.length === 0) {
    return (
      <div className="min-h-screen p-3 sm:p-4 md:p-6 lg:p-8 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
            <QrCode size={28} className="text-destructive" />
          </div>
          <p className="text-destructive text-sm mb-2 font-medium">Failed to load tags</p>
          <p className="text-foreground-tertiary text-xs mb-6">{error?.message || 'An unexpected error occurred.'}</p>
          <button onClick={() => refetch()} className="px-6 py-3 bg-primary text-primary-foreground font-medium rounded-md hover:bg-primary/90 transition-colors cursor-pointer">Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex items-center justify-end gap-2.5 flex-wrap">
        <button
          type="button"
          onClick={() => setBatchOpen(true)}
          className="px-4 py-2.5 bg-card hover:bg-muted text-foreground-secondary hover:text-foreground border border-border rounded-md font-medium transition-all shadow-sm active:scale-95 flex items-center gap-2 text-sm cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Layers size={16} className="text-foreground-secondary" />
          Batch Generate
        </button>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-4.5 py-2.5 bg-[#1E2025] hover:bg-[#282B32] text-white border border-[#323640] rounded-md font-medium shadow-sm transition-all active:scale-95 flex items-center gap-2 text-sm cursor-pointer select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/20"
        >
          <Plus size={16} />
          Create Tag
        </button>
      </div>

      {/* Stats */}
      <TagsStatsCards stats={statsData || {}} />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-foreground-secondary hover:text-foreground hover:bg-muted'
          }`}
        >
          All QR Tags
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('batches')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'batches'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-foreground-secondary hover:text-foreground hover:bg-muted'
          }`}
        >
          <Layers size={15} />
          <span>Generated Batches</span>
          {batchesData?.meta?.total > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
              {batchesData.meta.total}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'batches' ? (
        <TagBatchesList
          batches={batchesData.data}
          meta={batchesData.meta}
          onPageChange={(p) => setBatchesPage(p)}
          onDownloadCsv={handleDownloadCsv}
          onDownloadZip={handleDownloadZip}
          onDeleteBatch={handleDeleteBatchPrompt}
          onFilterByBatch={handleFilterByBatch}
          isLoading={batchesLoading}
          isError={batchesError}
          onRetry={refetchBatches}
        />
      ) : (
        <>
          {/* Filters */}
          <TagsFilters
            search={search}
            onSearchChange={handleSearchChange}
            status={status}
            onStatusChange={handleStatusChange}
            totalItems={meta.total}
            isLoading={isFetching}
          />
          {batchId && (
            <div className="flex items-center gap-2 text-xs text-foreground-secondary">
              <span>Filtering by Batch: <strong className="font-mono text-primary">{batchId}</strong></span>
              <button
                type="button"
                onClick={() => { setBatchId(''); setPage(1); setSelectedIds([]); }}
                className="text-destructive hover:underline cursor-pointer"
              >
                Clear Batch Filter
              </button>
            </div>
          )}

          {/* Bulk Action Toolbar */}
      {selectedIds.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 p-3 sm:px-4 rounded-xl bg-card border border-primary/30 shadow-md"
        >
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-primary px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={handleClearSelection}
              className="text-xs text-foreground-secondary hover:text-foreground flex items-center gap-1 cursor-pointer transition-colors"
            >
              <X size={13} />
              Clear Selection
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportSelectedCsv}
              disabled={bulkExportCsvLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
            >
              {bulkExportCsvLoading ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
              Export CSV
            </button>

            <button
              type="button"
              onClick={handleExportSelectedZip}
              disabled={bulkExportZipLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-primary/30 bg-primary/10 hover:bg-primary/20 text-xs font-medium text-primary transition-all cursor-pointer disabled:opacity-50"
            >
              {bulkExportZipLoading ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              Download ZIP
            </button>

            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              disabled={bulkDeleteLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-destructive/30 bg-destructive/10 hover:bg-destructive/20 text-xs font-medium text-destructive transition-all cursor-pointer disabled:opacity-50"
            >
              {bulkDeleteLoading ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
              Delete Selected
            </button>
          </div>
        </motion.div>
      )}

      {/* No results */}
      {!isLoading && tags.length === 0 && (
        <Card className="p-10 sm:p-12">
          <div className="text-center">
            <QrCode size={40} className="mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground mb-1">No tags found</p>
            <p className="text-xs text-foreground-tertiary">Try adjusting your search or filter criteria.</p>
          </div>
        </Card>
      )}

      {/* Desktop table */}
      {tags.length > 0 && (
        <div className="hidden lg:block">
          <TagsTable
            tags={tags}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onSelectAll={handleSelectAll}
            onShowQR={handleShowQR}
            onDownload={handleDownload}
            onAssign={handleAssignToOrder}
            onToggleStatus={handleToggleStatus}
            onResetToUnused={handleResetToUnused}
            onDelete={handleDelete}
          />
        </div>
      )}

      {/* Mobile cards */}
      {tags.length > 0 && (
        <TagMobileCards
          tags={tags}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onSelectAll={handleSelectAll}
          onShowQR={handleShowQR}
          onToggleStatus={handleToggleStatus}
          onResetToUnused={handleResetToUnused}
          onDelete={handleDelete}
        />
      )}

      {/* Pagination */}
      {meta.totalPage > 1 && (
        <Pagination
          currentPage={meta.page}
          totalPages={meta.totalPage}
          totalItems={meta.total}
          itemsPerPage={limit}
          onPageChange={(p) => { setPage(p); setSelectedIds([]); }}
          onItemsPerPageChange={(newLimit) => {
            setLimit(newLimit);
            setPage(1);
            setSelectedIds([]);
          }}
          itemsPerPageOptions={[25, 50, 100]}
          label="tags"
          className="pt-2"
        />
      )}
        </>
      )}

      {/* Offscreen Canvas for Direct PNG Downloads */}
      {downloadTag && (
        <div id="hidden-qr-download" className="hidden" style={{ display: 'none' }}>
          <QRCodeCanvas
            value={getPublicTagUrl(downloadTag.tagCode)}
            size={220}
            level="H"
            includeMargin
          />
        </div>
      )}

      {/* Dialogs */}
      {qrTag && <TagQRDialog open={!!qrTag} onOpenChange={(o) => { if (!o) setQrTag(null); }} tag={qrTag} />}
      <TagCreateDialog open={createOpen} onOpenChange={setCreateOpen} onSave={handleCreateSave} isLoading={createLoading} />
      {batchOpen && (
        <TagBatchGenerateDialog
          open={batchOpen}
          onOpenChange={(open) => {
            setBatchOpen(open);
            if (!open) setCompletedBatch(null);
          }}
          onSave={handleBatchGenerateSave}
          isLoading={batchLoading}
          completedBatch={completedBatch}
          onDownloadCsv={handleDownloadCsv}
          onDownloadZip={handleDownloadZip}
        />
      )}
      <AssignOrderModal open={assignOpen} onOpenChange={setAssignOpen} onAssign={handleAssignConfirm} />

      <ConfirmDialog
        open={toggleOpen}
        onOpenChange={setToggleOpen}
        variant={toggleTag?.isActive ? 'suspend' : 'activate'}
        userName={toggleTag?.tagCode || ''}
        title={toggleTag?.isActive ? 'Disable QR Tag' : 'Enable QR Tag'}
        description={
          toggleTag?.isActive
            ? 'This tag will be disabled and will not resolve quotes until re-enabled.'
            : 'This tag will be activated and ready to resolve quotes.'
        }
        confirmLabel={toggleTag?.isActive ? 'Disable Tag' : 'Enable Tag'}
        onConfirm={handleToggleConfirm}
        isLoading={updateTag.isPending}
      />
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={(open) => {
          setResetOpen(open);
          if (!open) setTagToReset(null);
        }}
        variant="suspend"
        userName={tagToReset?.tagCode || ''}
        title="Reset QR Tag to Unused"
        description="This will remove the previous customer association, clear category, gift, and quote assignments, and return the tag to an unused resellable state. The physical QR code and historical order/scan records will be preserved."
        confirmLabel="Reset to Unused"
        onConfirm={handleResetConfirm}
        isLoading={resetTagMutation.isPending}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        variant="delete"
        userName={tagToDelete?.tagCode || ''}
        title="Permanently Delete QR Tag"
        description="Are you sure you want to permanently delete this unassigned tag? This action cannot be undone."
        confirmLabel="Delete Permanently"
        onConfirm={handleDeleteConfirm}
        isLoading={deleteLoading || deleteTagMutation.isPending}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        variant="delete"
        userName={`${selectedIds.length} tag(s)`}
        title="Delete Selected QR Tags"
        description="Are you sure you want to delete the selected tags? Note that only unassigned and unactivated tags will be deleted. Any claimed or order-assigned tags will be protected and preserved."
        confirmLabel={`Delete ${selectedIds.length} Tag(s)`}
        onConfirm={handleBulkDeleteConfirm}
        isLoading={bulkDeleteLoading}
      />
      <ConfirmDialog
        open={batchDeleteOpen}
        onOpenChange={setBatchDeleteOpen}
        variant="delete"
        userName={batchToDelete?.batchId || ''}
        title={`Permanently Delete QR Batch: ${batchToDelete?.batchId || ''}`}
        description={`This action is permanent and cannot be undone. Deleting this batch will permanently remove the batch record and all ${
          batchToDelete?.remainingCount ?? batchToDelete?.createdQuantity ?? 0
        } associated unused QR tag(s) from the database.${
          (batchToDelete?.claimedCount ?? 0) > 0
            ? ` Warning: this batch currently has ${batchToDelete.claimedCount} claimed/assigned tag(s) — deletion will be blocked until those tags are reset or unassigned.`
            : ''
        }`}
        confirmLabel="Delete Batch Permanently"
        onConfirm={handleDeleteBatchConfirm}
        isLoading={batchDeleteLoading}
      />

      <Toaster position="top-right" toastOptions={{ duration: 3000, style: { borderRadius: '12px', background: 'var(--popover)', color: 'var(--popover-foreground)', border: '1px solid var(--border)' }, success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } }, error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } } }} />
    </div>
  );
}
