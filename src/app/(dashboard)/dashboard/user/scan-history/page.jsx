'use client';

import { motion } from 'framer-motion';
import {
  ScanHistoryCard,
  ScanHistoryDetailModal,
  ScanHistoryEmptyState,
  ScanHistoryErrorState,
  ScanHistoryHeader,
  ScanHistorySkeleton,
} from '@/components/dashboard/user/scan-history';
import useScanHistory from '@/hooks/scan-history/useScanHistory';

/**
 * Latest Quotes Page (Customer Dashboard)
 * Route: /dashboard/user/scan-history
 *
 * Displays only the user's 2 most recently revealed quotes with View, Save,
 * and Share actions. Collection remains a separate feature (/dashboard/user/favorites).
 */
export default function ScanHistoryPage() {
  const {
    history,
    loading,
    error,
    selectedItem,
    isModalOpen,
    viewDetail,
    closeDetail,
    fetchHistory,
  } = useScanHistory();

  // Strictly display at most the 2 most recently revealed quotes
  const latestQuotes = (history || []).slice(0, 2);

  // Loading state
  if (loading && latestQuotes.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
          <ScanHistoryHeader />
          <div className="mt-6">
            <ScanHistorySkeleton />
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
          <ScanHistoryHeader />
          <div className="mt-6">
            <ScanHistoryErrorState error={error} onRetry={fetchHistory} />
          </div>
        </div>
      </div>
    );
  }

  // Empty state — when the user has not revealed any quotes yet
  if (!loading && latestQuotes.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
          <ScanHistoryHeader />
          <div className="mt-6">
            <ScanHistoryEmptyState />
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen bg-background"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24">
        {/* Header */}
        <ScanHistoryHeader />

        {/* Latest 2 Revealed Quotes */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {latestQuotes.map((item) => (
            <ScanHistoryCard
              key={item._id}
              item={item}
              onViewDetail={viewDetail}
              view="grid"
            />
          ))}
        </div>
      </div>

      {/* Quote Detail Modal (View, Save, Share) */}
      <ScanHistoryDetailModal
        isOpen={isModalOpen}
        onClose={closeDetail}
        data={selectedItem}
      />
    </motion.div>
  );
}
