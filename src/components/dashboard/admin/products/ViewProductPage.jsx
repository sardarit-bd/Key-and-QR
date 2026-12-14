'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Edit3,
  FileText,
  Image as ImageIcon,
  Layers,
  Package,
  Tag,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminProductDetail } from '@/hooks/dashboard/useAdminProducts';
import {
  PRODUCT_LABEL_CLASS,
  PRODUCT_SECTION_CARD_CLASS,
  PRODUCT_PREVIEW_IMAGE_CLASS,
} from './productForm.styles';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StockBadge({ stock = 0 }) {
  let style = 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
  let label = 'In Stock';
  let Icon = CheckCircle2;

  if (stock <= 0) {
    style = 'text-red-500 bg-red-500/10 border-red-500/20';
    label = 'Out of Stock';
    Icon = AlertCircle;
  } else if (stock <= 2) {
    style = 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20';
    label = 'Low Stock';
    Icon = AlertCircle;
  }

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${style}`}>
      <Icon size={12} />
      {stock} — {label}
    </span>
  );
}

export default function ViewProductPage({ productId }) {
  const { data, isLoading, isError } = useAdminProductDetail(productId, {
    enabled: Boolean(productId),
  });
  const product = data?.product || data || null;

  if (isLoading) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 pb-16 space-y-6">
        <Skeleton className="h-10 w-56 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 pb-16">
        <div className={`${PRODUCT_SECTION_CARD_CLASS} text-center py-12 space-y-3`}>
          <p className="text-sm font-semibold text-foreground">Product not found</p>
          <p className="text-xs text-foreground-tertiary">
            This product may have been removed or is unavailable.
          </p>
          <Link
            href="/dashboard/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <ArrowLeft size={14} /> Back to Products
          </Link>
        </div>
      </div>
    );
  }

  const mainImage = product.image?.url || null;
  const gallery = Array.isArray(product.gallery)
    ? product.gallery.map((g) => (typeof g === 'string' ? g : g?.url)).filter(Boolean)
    : [];
  const categoryName =
    product.categoryId?.name ||
    (typeof product.category === 'object' ? product.category?.name : product.category) ||
    'Uncategorized';

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 pb-16 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/admin/products"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground-secondary hover:text-foreground hover:bg-muted/60 transition-colors"
            aria-label="Back to products"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Product Details
            </h1>
            <p className="text-xs sm:text-sm text-foreground-tertiary mt-0.5">
              Read-only catalog overview and availability status.
            </p>
          </div>
        </div>

        <Link
          href={`/dashboard/admin/products/${product._id || productId}/edit`}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#1E2025] hover:bg-[#282B32] text-white border border-[#323640] px-4 text-xs sm:text-sm font-medium shadow-xs transition-colors shrink-0"
        >
          <Edit3 size={14} />
          Edit Product
        </Link>
      </div>

      {/* 2-Column Layout matching Create & Edit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN — Product Preview */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          <div className={`${PRODUCT_SECTION_CARD_CLASS} space-y-4`}>
            <div className={PRODUCT_PREVIEW_IMAGE_CLASS}>
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-foreground-tertiary p-6">
                  <ImageIcon size={24} className="opacity-50 mb-2" />
                  <p className="text-xs">No image available</p>
                </div>
              )}
            </div>

            {gallery.length > 0 && (
              <div className="grid grid-cols-5 gap-2">
                {gallery.map((url, idx) => (
                  <div
                    key={idx}
                    className="aspect-square overflow-hidden rounded-lg border border-border/60 bg-muted/20"
                  >
                    <img
                      src={url}
                      alt={`${product.name} gallery ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground leading-snug break-words">
                  {product.name}
                </h2>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                    product.isActive !== false
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-muted text-foreground-tertiary border-border'
                  }`}
                >
                  {product.isActive !== false ? 'Active' : 'Inactive'}
                </span>
              </div>

              <p className="text-xs text-foreground-tertiary">
                {categoryName}
                {product.brand ? ` · ${product.brand}` : ''}
              </p>

              <div className="flex items-baseline justify-between pt-2 border-t border-border/60">
                <div>
                  <p className={PRODUCT_LABEL_CLASS}>Price</p>
                  <p className="text-lg font-bold text-foreground mt-0.5">
                    ${Number(product.price ?? 0).toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p className={PRODUCT_LABEL_CLASS}>Stock</p>
                  <div className="mt-1">
                    <StockBadge stock={Number(product.stock ?? 0)} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN — Read-Only Sections */}
        <div className="lg:col-span-8 space-y-6">
          {/* Product Information */}
          <section className={`${PRODUCT_SECTION_CARD_CLASS} sm:p-6 space-y-5`}>
            <div className="flex items-center gap-2.5 border-b border-border/60 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Package size={16} />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Product Information
                </h2>
                <p className="text-xs text-foreground-tertiary">
                  Core product attributes and catalog classification.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <p className={PRODUCT_LABEL_CLASS}>Product Name</p>
                <p className="text-sm font-medium text-foreground mt-1">{product.name || '—'}</p>
              </div>
              <div>
                <p className={PRODUCT_LABEL_CLASS}>Category</p>
                <p className="text-sm font-medium text-foreground mt-1 inline-flex items-center gap-1.5">
                  <Tag size={13} className="text-foreground-tertiary" />
                  {categoryName}
                </p>
              </div>
              <div>
                <p className={PRODUCT_LABEL_CLASS}>Brand</p>
                <p className="text-sm font-medium text-foreground mt-1">{product.brand || '—'}</p>
              </div>
              <div>
                <p className={PRODUCT_LABEL_CLASS}>Inventory</p>
                <p className="text-sm font-medium text-foreground mt-1 inline-flex items-center gap-1.5">
                  <Layers size={13} className="text-foreground-tertiary" />
                  {product.stock ?? 0} units
                </p>
              </div>
              <div>
                <p className={PRODUCT_LABEL_CLASS}>Unit Price</p>
                <p className="text-sm font-medium text-foreground mt-1 inline-flex items-center gap-1">
                  <DollarSign size={13} className="text-foreground-tertiary" />
                  {Number(product.price ?? 0).toFixed(2)} USD
                </p>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-border/50">
                <p className={PRODUCT_LABEL_CLASS}>Description</p>
                <p className="text-sm text-foreground-secondary mt-1.5 leading-relaxed whitespace-pre-line flex items-start gap-2">
                  <FileText size={14} className="text-foreground-tertiary shrink-0 mt-0.5" />
                  <span>{product.description || 'No description provided.'}</span>
                </p>
              </div>
            </div>
          </section>

          {/* Metadata & Timestamps */}
          <section className={`${PRODUCT_SECTION_CARD_CLASS} sm:p-6 space-y-4`}>
            <div className="border-b border-border/60 pb-3.5">
              <h2 className="text-sm sm:text-base font-semibold text-foreground">
                Catalog Metadata
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className={PRODUCT_LABEL_CLASS}>Created At</p>
                <p className="text-sm text-foreground mt-1 inline-flex items-center gap-1.5">
                  <Calendar size={13} className="text-foreground-tertiary" />
                  {formatDate(product.createdAt)}
                </p>
              </div>
              <div>
                <p className={PRODUCT_LABEL_CLASS}>Last Updated</p>
                <p className="text-sm text-foreground mt-1 inline-flex items-center gap-1.5">
                  <Calendar size={13} className="text-foreground-tertiary" />
                  {formatDate(product.updatedAt)}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
