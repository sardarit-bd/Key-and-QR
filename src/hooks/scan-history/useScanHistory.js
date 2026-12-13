import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import scanHistoryService from '@/services/scanHistory-service/scanHistory.service';

const MAX_LATEST_QUOTES = 2;

const normalizeLatestQuoteItem = (item) => {
  if (!item) return null;
  const quote = item.quote || null;
  const resolvedCategory =
    quote?.category ||
    (typeof item.category === 'object' ? item.category?.slug || item.category?.name : item.category) ||
    item.categorySlug ||
    'inspire';

  return {
    ...item,
    _id: item._id || item.id,
    quote,
    category: resolvedCategory,
    createdAt: item.receivedAt || item.revealedAt || item.createdAt || null,
  };
};

/**
 * Custom hook for Customer Dashboard — Latest Quotes.
 * Fetches only the user's 2 most recently revealed quotes (preserving full
 * reveal history in the backend and keeping Collection separate).
 */
export const useScanHistory = () => {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const userId = user?._id || user?.id || null;

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Check authentication
  useEffect(() => {
    if (isInitialized && !userId) {
      router.push('/login?redirect=/dashboard/user/scan-history');
    }
  }, [isInitialized, userId, router]);

  /**
   * Fetch the 2 most recently revealed quotes (from received-quotes history,
   * falling back to scan history if no received-quotes exist yet).
   */
  const fetchHistory = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      let items = [];

      try {
        const res = await api.get(`/received-quotes/history?page=1&limit=${MAX_LATEST_QUOTES}`);
        const raw = res.data?.data || [];
        if (Array.isArray(raw) && raw.length > 0) {
          items = raw;
        }
      } catch {
        // Fall through to scan history fallback
      }

      if (items.length === 0) {
        const fallback = await scanHistoryService.getScanHistory({
          page: 1,
          limit: MAX_LATEST_QUOTES,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        });
        if (fallback.success) {
          items = fallback.data || [];
        } else if (items.length === 0) {
          setError(fallback.message || 'Failed to load latest quotes. Please try again.');
          setHistory([]);
          return;
        }
      }

      const normalized = items
        .map(normalizeLatestQuoteItem)
        .filter((entry) => entry && entry.quote)
        .slice(0, MAX_LATEST_QUOTES);

      setHistory(normalized);
    } catch {
      setError('Failed to load latest quotes. Please try again.');
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const viewDetail = useCallback((item) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setIsModalOpen(false);
    setSelectedItem(null);
  }, []);

  useEffect(() => {
    if (userId && isInitialized) {
      fetchHistory();
    }
  }, [userId, isInitialized, fetchHistory]);

  return {
    history,
    loading,
    error,
    selectedItem,
    isModalOpen,
    viewDetail,
    closeDetail,
    fetchHistory,
    isAuthenticated: !!user,
  };
};

export default useScanHistory;
