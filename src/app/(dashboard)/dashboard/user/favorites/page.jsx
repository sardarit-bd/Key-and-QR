'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFavorites, useRemoveFavoriteMutation, useFavoriteStats } from '@/hooks/favorite-service/useFavorites';
import Pagination from '@/components/ui/Pagination';
import FavoritesHeader from '@/components/dashboard/user/favorites/FavoritesHeader';
import FavoritesStats from '@/components/dashboard/user/favorites/FavoritesStats';
import FavoritesFilters from '@/components/dashboard/user/favorites/FavoritesFilters';
import FavoriteCard from '@/components/dashboard/user/favorites/FavoriteCard';
import { FavoritesEmptyState, FavoritesFilteredEmpty } from '@/components/dashboard/user/favorites/FavoritesEmptyStates';
import { useQuoteCategories } from '@/hooks/category/useQuoteCategories';
import useShareQuote from '@/hooks/useShareQuote';
import DashboardPageContainer from '@/components/dashboard/shared/DashboardPageContainer';

const FavoriteDetailModal = dynamic(() => import('@/components/dashboard/user/favorites/FavoriteDetailModal'), { ssr: false });
const ShareQuoteModal = dynamic(() => import('@/components/public/quote/ShareQuoteModal'), { ssr: false });

const FAVORITES_PER_PAGE = 12;

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: (i) => ({ opacity: 1, y: 0, transition: { delay: (i % 3) * 0.06, duration: 0.3, ease: 'easeOut' } }),
};

export default function FavoritesPage() {
  const [page, setPage] = useState(1);
  const [view, setView] = useState('grid');
  const { isShareOpen, shareData, closeShare, shareQuote } = useShareQuote();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [detailItem, setDetailItem] = useState(null);

  // Server-driven: search/category/sort all pass through to the backend.
  // sortBy / sortOrder computed from local sort state:
  const sortBy = sort === 'oldest' ? 'createdAt' : 'createdAt';
  const sortOrder = sort === 'oldest' ? 'asc' : 'desc';

  const { data, isLoading, isError, error } = useFavorites({
    page,
    limit: FAVORITES_PER_PAGE,
    type: 'quote',
    search: search ? search : undefined,
    category: category !== 'all' ? category : '',
    sortBy,
    sortOrder,
  });
  const { data: statsRaw } = useFavoriteStats();
  const removeFavorite = useRemoveFavoriteMutation();
  const { data: quoteCategories = [] } = useQuoteCategories();

  const favorites = useMemo(() => {
    return (data?.data || []).filter(
      (item) => item && item.quote && typeof item.quote === 'object'
    );
  }, [data?.data]);
  const meta = data?.meta || { page: 1, limit: FAVORITES_PER_PAGE, total: 0, totalPage: 0 };

  // Alphabetical sort (A-Z) handling
  const displayedFavorites = useMemo(() => {
    if (sort === 'alphabetical') {
      return [...favorites].sort((a, b) => {
        const aText = (a.quote?.text || a.text || '').trim();
        const bText = (b.quote?.text || b.text || '').trim();
        return aText.localeCompare(bText);
      });
    }
    return favorites;
  }, [favorites, sort]);

  // Reset page when filters change.
  useEffect(() => { setPage(1); }, [search, category, sort]);

  const handleRemove = useCallback((favoriteId) => { removeFavorite.mutate(favoriteId); }, [removeFavorite]);
  const handleReset = useCallback(() => { setSearch(''); setCategory('all'); setSort('newest'); }, []);

  // Compute stats from the favorites response (total + distinct categories from the current page).
  const stats = useMemo(() => {
    const cats = new Set(favorites.map((f) => f.quote?.category).filter(Boolean));
    return {
      total: meta.total || 0,
      categories: cats.size || 0,
      recently: 0,
      collections: 1,
    };
  }, [favorites, meta.total]);

  if (isLoading && favorites.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardPageContainer className="pb-6 sm:pb-8 lg:pb-12">
          {/* Compact filter bar skeleton matching FavoritesFilters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="h-10 w-full sm:max-w-xs rounded-xl border border-white/6 bg-card animate-pulse light:border-[#E8DFCE]/80" />
            <div className="flex items-center gap-2">
              <div className="h-10 w-28 rounded-xl border border-white/6 bg-card animate-pulse light:border-[#E8DFCE]/80" />
              <div className="h-10 w-24 rounded-xl border border-white/6 bg-card animate-pulse light:border-[#E8DFCE]/80" />
              <div className="h-10 w-20 rounded-xl border border-white/6 bg-card animate-pulse light:border-[#E8DFCE]/80" />
            </div>
          </div>

          {/* Card grid skeleton matching FavoriteCard & actual responsive grid */}
          <div className="mt-6 grid grid-cols-1 items-start sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="relative mx-auto w-full max-w-[340px] aspect-[3/4] rounded-2xl border border-white/6 bg-card animate-pulse light:border-[#E8DFCE]/80 overflow-hidden"
              >
                <div className="absolute top-3 right-3 h-6 w-20 rounded-full bg-muted/60" />
                <div className="absolute bottom-3 left-3 right-3 h-11 rounded-2xl bg-muted/50" />
              </div>
            ))}
          </div>
        </DashboardPageContainer>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardPageContainer>
          <FavoritesHeader total={0} />
          <div className="mt-10 flex flex-col items-center justify-center px-4 py-14 text-center">
            <div className="relative"><div className="absolute inset-0 rounded-full bg-red-500/15 blur-2xl" />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-red-400/25 bg-red-500/10"><span className="text-2xl">&#9888;&#65039;</span></div>
            </div>
            <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">Oops! Something went wrong</h3>
            <p className="mt-2 max-w-sm text-sm text-foreground-tertiary">{error?.message || 'Failed to load favorites.'}</p>
            <button onClick={() => window.location.reload()} className="mt-6 h-10 cursor-pointer rounded-xl border border-white/6 bg-muted px-5 text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-muted hover:shadow-md light:border-[#E8DFCE]/80">Try Again</button>
          </div>
        </DashboardPageContainer>
      </div>
    );
  }

  const hasActiveFilters = Boolean((search && search.trim()) || (category && category !== 'all') || (sort && sort !== 'newest'));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="min-h-screen bg-background">
      <DashboardPageContainer className="pb-6 sm:pb-8 lg:pb-12">
        <div>
          <FavoritesFilters
            search={search}
            category={category}
            sort={sort}
            view={view}
            categories={quoteCategories}
            onSearchChange={setSearch}
            onCategoryChange={setCategory}
            onSortChange={setSort}
            onViewChange={setView}
            onReset={handleReset}
            totalItems={meta.total}
            isLoading={isLoading}
          />
        </div>

        <div className="mt-6">
          {favorites.length === 0 ? (
            hasActiveFilters ? <FavoritesFilteredEmpty onReset={handleReset} /> : <FavoritesEmptyState />
          ) : (
            <div>
              <AnimatePresence mode="wait">
                <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                  className={`grid ${view === 'grid' ? 'grid-cols-1 items-start sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5' : 'grid-cols-1 gap-4'}`}>
                  {displayedFavorites.map((fav, i) => (
                    <motion.div key={fav._id} custom={i} initial="hidden" animate="show" variants={itemVariants}>
                      <FavoriteCard favorite={fav} view={view} onRemove={handleRemove} onViewDetail={setDetailItem} onShare={shareQuote} />
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>
              {meta.totalPage > 1 && (
                <div className="mt-10"><Pagination currentPage={meta.page} totalPages={meta.totalPage} onPageChange={setPage} /></div>
              )}
            </div>
          )}
        </div>
      </DashboardPageContainer>

      {detailItem && (
        <FavoriteDetailModal favorite={detailItem} onClose={() => setDetailItem(null)} onRemove={handleRemove} onShare={shareQuote} />
      )}

      {/* Unified Share Quote Modal */}
      {isShareOpen && (
        <ShareQuoteModal
          isOpen={isShareOpen}
          onClose={closeShare}
          quoteData={shareData}
        />
      )}
    </motion.div>
  );
}
