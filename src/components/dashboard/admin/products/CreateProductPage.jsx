'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Package,
  Plus,
  RotateCcw,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import QuantityInput from '@/components/ui/QuantityInput';
import { useProductCategories } from '@/hooks/product-category/useProductCategories';
import {
  useAdminProductActions,
  useAdminProductDetail,
} from '@/hooks/dashboard/useAdminProducts';
import { Skeleton } from '@/components/ui/skeleton';
import {
  PRODUCT_CONTROL_CLASS,
  PRODUCT_TEXTAREA_CLASS,
  PRODUCT_LABEL_CLASS,
  PRODUCT_SECTION_CARD_CLASS,
  PRODUCT_PREVIEW_IMAGE_CLASS,
} from './productForm.styles';

const STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

/**
 * Non-scroll-locking accessible dropdown for CreateProductPage.
 * Prevents Radix body scroll-lock layout shift and sticky header glitches
 * while preserving click-outside and Escape-to-close behavior.
 */
function FormDropdown({
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  disabled = false,
  hasError = false,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selected = options.find((opt) => String(opt.value) === String(value));

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${PRODUCT_CONTROL_CLASS} ${
          hasError ? 'border-destructive' : ''
        }`}
      >
        <span className={selected ? 'truncate text-foreground' : 'truncate text-muted-foreground'}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-muted-foreground transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {options.length === 0 ? (
            <div className="px-2.5 py-2 text-xs text-muted-foreground">No options available</div>
          ) : (
            options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-accent/15 text-foreground font-medium'
                      : 'text-popover-foreground hover:bg-muted/70'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check size={14} className="shrink-0 text-primary" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function validateImageType(file) {
  return file.type.startsWith('image/');
}

function validateImageSize(file, maxBytes = 5 * 1024 * 1024) {
  return file.size <= maxBytes;
}

function isValidObjectId(val) {
  return typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());
}

function getCategoryObjectId(cat) {
  if (!cat) return '';
  if (typeof cat === 'string') {
    return isValidObjectId(cat) ? cat.trim() : '';
  }
  if (typeof cat === 'object') {
    if (cat._id && isValidObjectId(String(cat._id))) return String(cat._id);
    if (cat.id && isValidObjectId(String(cat.id))) return String(cat.id);
  }
  return '';
}

export default function CreateProductPage({ mode = 'create', productId = null }) {
  const isEdit = mode === 'edit';
  const router = useRouter();
  const {
    data: productData,
    isLoading: isProductLoading,
    isError: isProductError,
  } = useAdminProductDetail(productId, { enabled: isEdit && Boolean(productId) });
  const {
    data: categoriesData,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = useProductCategories();
  const { createProduct, updateProduct } = useAdminProductActions();

  const product = productData?.product || productData || null;

  const categories = Array.isArray(categoriesData)
    ? categoriesData
    : categoriesData?.data || [];

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [stock, setStock] = useState('0');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState('true');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (isEdit && product && !hydratedRef.current) {
      hydratedRef.current = true;
      setName(product.name || '');
      setPrice(String(product.price ?? ''));
      const initialCatId =
        getCategoryObjectId(product.categoryId) ||
        getCategoryObjectId(product.category) ||
        '';
      setCategoryId(initialCatId);
      setBrand(product.brand || '');
      setStock(String(product.stock ?? '0'));
      setDescription(product.description || '');
      setIsActive(product.isActive !== false ? 'true' : 'false');
      setImageFile(null);
      setImagePreview(product.image?.url || null);
      setGalleryFiles([]);
      setGalleryPreviews(
        Array.isArray(product.gallery)
          ? product.gallery.map((g) => (typeof g === 'string' ? g : g?.url)).filter(Boolean)
          : []
      );
      setErrors({});
    }
  }, [isEdit, product]);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  useEffect(() => {
    return () => {
      galleryPreviews.forEach((preview) => {
        if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
      });
    };
  }, [galleryPreviews]);

  const selectedCategoryObj = categories.find(
    (c) => String(c._id || c.id) === String(categoryId)
  );
  const selectedCategoryName = selectedCategoryObj?.name || 'Uncategorized';
  const numericPrice = Number(price);
  const displayPrice =
    price !== '' && !Number.isNaN(numericPrice) && numericPrice >= 0
      ? `$${numericPrice.toFixed(2)}`
      : '$0.00';

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!validateImageType(file)) {
      setErrors((prev) => ({ ...prev, image: 'Only image files are allowed' }));
      return;
    }
    if (!validateImageSize(file)) {
      setErrors((prev) => ({ ...prev, image: 'Image must be under 5MB' }));
      return;
    }

    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, image: null }));
  };

  const removeImage = () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGallerySelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((file) => {
      if (!validateImageType(file)) {
        setErrors((prev) => ({ ...prev, gallery: 'Only image files are allowed' }));
        return false;
      }
      if (!validateImageSize(file)) {
        setErrors((prev) => ({ ...prev, gallery: 'Each gallery image must be under 5MB' }));
        return false;
      }
      return true;
    });

    if (validFiles.length + galleryPreviews.length > 5) {
      setErrors((prev) => ({ ...prev, gallery: 'Maximum 5 gallery images allowed' }));
      return;
    }

    const newPreviews = validFiles.map((file) => URL.createObjectURL(file));
    setGalleryFiles((prev) => [...prev, ...validFiles]);
    setGalleryPreviews((prev) => [...prev, ...newPreviews]);
    setErrors((prev) => ({ ...prev, gallery: null }));
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const removeGalleryImage = (index) => {
    const preview = galleryPreviews[index];
    const isBlob = preview?.startsWith('blob:');
    if (isBlob) {
      URL.revokeObjectURL(preview);
      const blobIndex = galleryPreviews
        .slice(0, index)
        .filter((p) => p.startsWith('blob:')).length;
      setGalleryFiles((prev) => prev.filter((_, i) => i !== blobIndex));
    }
    setGalleryPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const moveGalleryImage = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= galleryPreviews.length) return;

    const nextPreviews = [...galleryPreviews];
    [nextPreviews[index], nextPreviews[targetIndex]] = [
      nextPreviews[targetIndex],
      nextPreviews[index],
    ];
    setGalleryPreviews(nextPreviews);

    const nextFiles = [...galleryFiles];
    [nextFiles[index], nextFiles[targetIndex]] = [
      nextFiles[targetIndex],
      nextFiles[index],
    ];
    setGalleryFiles(nextFiles);
  };

  const handleReset = () => {
    removeImage();
    galleryPreviews.forEach((p) => {
      if (p.startsWith('blob:')) URL.revokeObjectURL(p);
    });
    setName('');
    setPrice('');
    setCategoryId('');
    setBrand('');
    setStock('0');
    setDescription('');
    setIsActive('true');
    setGalleryFiles([]);
    setGalleryPreviews([]);
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Product name required';
    if (!categoryId || !categoryId.trim() || !isValidObjectId(categoryId.trim())) {
      newErrors.categoryId = 'Valid category selection required';
    }
    if (!price || Number.isNaN(Number(price)) || Number(price) < 0) {
      newErrors.price = 'Valid price required';
    }
    if (stock === '' || Number.isNaN(Number(stock)) || Number(stock) < 0) {
      newErrors.stock = 'Valid stock quantity required';
    }
    if (!isEdit && !imageFile) {
      newErrors.image = 'Product image required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const selectedCategoryId = categoryId.trim();
    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('price', Number(price));
    formData.append('categoryId', selectedCategoryId);
    formData.append('category', selectedCategoryId);
    formData.append('brand', brand.trim());
    formData.append('stock', Number(stock));
    formData.append('description', description.trim());
    formData.append('isActive', isActive === 'true');
    if (imageFile) {
      formData.append('image', imageFile);
    }

    galleryFiles.forEach((file) => {
      formData.append('gallery', file);
    });

    setIsSubmitting(true);
    try {
      if (isEdit) {
        await updateProduct.mutateAsync({ id: productId, formData });
        toast.success('Product updated successfully');
      } else {
        await createProduct.mutateAsync(formData);
        toast.success('Product created successfully');
      }
      router.push('/dashboard/admin/products');
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          (isEdit ? 'Failed to update product' : 'Failed to create product')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isEdit && isProductLoading) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 pb-16 space-y-6">
        <Skeleton className="h-10 w-56 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isEdit && (isProductError || !product)) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 pb-16">
        <div className={`${PRODUCT_SECTION_CARD_CLASS} text-center py-12 space-y-3`}>
          <p className="text-sm font-semibold text-foreground">Product not found</p>
          <p className="text-xs text-foreground-tertiary">
            Unable to load this product for editing.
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
              {isEdit ? 'Edit Product' : 'Create Product'}
            </h1>
            <p className="text-xs sm:text-sm text-foreground-tertiary mt-0.5">
              {isEdit
                ? 'Update product details, pricing, and images.'
                : 'Add a new product to the MyInspireTag catalog.'}
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout: Left Live Preview + Right Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* LEFT COLUMN — Live Product Preview */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          <div className={`${PRODUCT_SECTION_CARD_CLASS} space-y-4`}>
            <div className={PRODUCT_PREVIEW_IMAGE_CLASS}>
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt={name || 'Product preview'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-6 text-foreground-tertiary">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted/60 border border-border/60">
                    <ImageIcon size={22} className="opacity-60" />
                  </div>
                  <p className="text-xs font-medium text-foreground-secondary">
                    No product image yet
                  </p>
                  <p className="text-[11px] text-foreground-tertiary mt-0.5">
                    Upload a photo to see the live preview
                  </p>
                </div>
              )}
            </div>

            {galleryPreviews.length > 0 && (
              <div className="grid grid-cols-5 gap-2">
                {galleryPreviews.map((url, idx) => (
                  <div
                    key={idx}
                    className="aspect-square overflow-hidden rounded-lg border border-border/60 bg-muted/20"
                  >
                    <img
                      src={url}
                      alt={`Gallery ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground leading-snug break-words">
                  {name.trim() || 'Untitled Product'}
                </h2>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                    isActive === 'true'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-muted text-foreground-tertiary border-border'
                  }`}
                >
                  {isActive === 'true' ? 'Active' : 'Inactive'}
                </span>
              </div>

              <p className="text-xs text-foreground-tertiary">
                {selectedCategoryName}
                {brand.trim() ? ` · ${brand.trim()}` : ''}
              </p>

              <div className="flex items-baseline justify-between pt-2 border-t border-border/60">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-foreground-tertiary">
                    Price
                  </p>
                  <p className="text-lg font-bold text-foreground">{displayPrice}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-foreground-tertiary">
                    Stock
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {stock || '0'} units
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN — Structured Form Sections */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section 1: Add Product Photo */}
          <section className={`${PRODUCT_SECTION_CARD_CLASS} sm:p-6 space-y-5`}>
            <div className="flex items-center gap-2.5 border-b border-border/60 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Upload size={16} />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Add Product Photo
                </h2>
                <p className="text-xs text-foreground-tertiary">
                  Upload main image (required, max 5MB) and optional gallery images (up to 5).
                </p>
              </div>
            </div>

            {/* Main Image Upload */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground-tertiary">
                Main Product Image *
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`relative flex min-h-[160px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors hover:border-primary/50 ${
                  imagePreview ? 'border-primary/30 bg-muted/20' : 'border-border'
                } ${errors.image ? 'border-destructive' : ''}`}
              >
                {imagePreview ? (
                  <div className="flex items-center gap-4 w-full">
                    <img
                      src={imagePreview}
                      alt="Main upload"
                      className="h-24 w-24 rounded-lg object-cover border border-border shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-left">
                      <p className="text-sm font-medium text-foreground truncate">
                        {imageFile?.name || 'Selected image'}
                      </p>
                      <p className="text-xs text-foreground-tertiary mt-0.5">
                        Click to replace image
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImage();
                      }}
                      aria-label="Remove main image"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background hover:bg-muted text-foreground-tertiary hover:text-foreground cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={22} className="mb-2 text-foreground-tertiary" />
                    <p className="text-sm font-medium text-foreground">
                      Click to upload product image
                    </p>
                    <p className="text-xs text-foreground-tertiary mt-1">
                      PNG, JPG, WEBP up to 5MB
                    </p>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>
              {errors.image && (
                <p className="text-xs text-destructive">{errors.image}</p>
              )}
            </div>

            {/* Gallery Images */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground-tertiary">
                  Gallery Images ({galleryPreviews.length}/5)
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={galleryPreviews.length >= 5}
                  onClick={() => galleryInputRef.current?.click()}
                  className="h-8 gap-1.5 text-xs cursor-pointer"
                >
                  <Plus size={14} />
                  Add Gallery Images
                </Button>
              </div>
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleGallerySelect}
                className="hidden"
              />
              {galleryPreviews.length === 0 ? (
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/80 bg-muted/10 px-4 py-5 text-xs font-medium text-foreground-secondary transition-colors hover:border-primary/50 hover:text-foreground"
                >
                  <Upload size={15} className="text-foreground-tertiary" />
                  <span>Click to add up to 5 gallery images (PNG, JPG, WEBP up to 5MB each)</span>
                </button>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {galleryPreviews.map((url, idx) => (
                    <div
                      key={idx}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted/20"
                    >
                      <img
                        src={url}
                        alt={`Gallery ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => moveGalleryImage(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move earlier"
                            className="flex h-6 w-6 items-center justify-center rounded-md bg-black/60 text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveGalleryImage(idx, 1)}
                            disabled={idx === galleryPreviews.length - 1}
                            aria-label="Move later"
                            className="flex h-6 w-6 items-center justify-center rounded-md bg-black/60 text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown size={12} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeGalleryImage(idx)}
                          aria-label="Remove gallery image"
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-600/90 text-white cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {galleryPreviews.length < 5 && (
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border/80 bg-muted/10 text-xs font-medium text-foreground-tertiary transition-colors hover:border-primary/50 hover:text-foreground"
                    >
                      <Plus size={16} />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              )}
              {errors.gallery && (
                <p className="text-xs text-destructive">{errors.gallery}</p>
              )}
            </div>
          </section>

          {/* Section 2: Product Information */}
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
                  Core product details, category, inventory, and visibility.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Name */}
              <div className="space-y-1 sm:col-span-2">
                <label className={PRODUCT_LABEL_CLASS}>
                  Product Name *
                </label>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: null }));
                  }}
                  placeholder="e.g. MyInspireTag Gold Medallion"
                  className={`${PRODUCT_CONTROL_CLASS} ${errors.name ? 'border-destructive' : ''}`}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name}</p>
                )}
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground-tertiary">
                  Product Category *
                </label>
                <FormDropdown
                  value={categoryId}
                  onChange={(val) => {
                    setCategoryId(val);
                    if (errors.categoryId) {
                      setErrors((prev) => ({ ...prev, categoryId: null }));
                    }
                  }}
                  options={categories.map((cat) => ({
                    value: String(cat._id || cat.id),
                    label: cat.name,
                  }))}
                  placeholder={
                    isCategoriesLoading
                      ? 'Loading categories...'
                      : isCategoriesError
                      ? 'Failed to load categories'
                      : 'Select category'
                  }
                  disabled={isCategoriesLoading}
                  hasError={Boolean(errors.categoryId)}
                />
                {errors.categoryId && (
                  <p className="text-xs text-destructive">{errors.categoryId}</p>
                )}
              </div>

              {/* Brand */}
              <div className="space-y-1">
                <label className={PRODUCT_LABEL_CLASS}>
                  Brand
                </label>
                <Input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. MyInspireTag"
                  className={PRODUCT_CONTROL_CLASS}
                />
              </div>

              {/* Stock */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground-tertiary">
                  Stock *
                </label>
                <QuantityInput
                  value={stock}
                  onChange={(val) => {
                    setStock(String(val));
                    if (errors.stock) setErrors((prev) => ({ ...prev, stock: null }));
                  }}
                  min={0}
                />
                {errors.stock && (
                  <p className="text-xs text-destructive">{errors.stock}</p>
                )}
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground-tertiary">
                  Status
                </label>
                <FormDropdown
                  value={isActive}
                  onChange={setIsActive}
                  options={STATUS_OPTIONS}
                />
              </div>

              {/* Description */}
              <div className="space-y-1 sm:col-span-2">
                <label className={PRODUCT_LABEL_CLASS}>
                  Description
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  placeholder="Describe the product materials, dimensions, and features..."
                  className={PRODUCT_TEXTAREA_CLASS}
                />
              </div>
            </div>
          </section>

          {/* Section 3: Pricing Details */}
          <section className={`${PRODUCT_SECTION_CARD_CLASS} sm:p-6 space-y-5`}>
            <div className="border-b border-border/60 pb-3.5">
              <h2 className="text-sm sm:text-base font-semibold text-foreground">
                Pricing Details
              </h2>
              <p className="text-xs text-foreground-tertiary">
                Set the unit selling price for this product.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className={PRODUCT_LABEL_CLASS}>
                  Price (USD) *
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => {
                    setPrice(e.target.value);
                    if (errors.price) setErrors((prev) => ({ ...prev, price: null }));
                  }}
                  placeholder="0.00"
                  className={`${PRODUCT_CONTROL_CLASS} ${errors.price ? 'border-destructive' : ''}`}
                />
                {errors.price && (
                  <p className="text-xs text-destructive">{errors.price}</p>
                )}
              </div>
            </div>
          </section>

          {/* Bottom Action Area */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
            {isEdit ? (
              <Link
                href="/dashboard/admin/products"
                className="inline-flex h-9 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-border bg-transparent px-4 text-sm font-medium text-foreground-secondary hover:bg-muted/60 hover:text-foreground transition-colors"
              >
                Cancel
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={isSubmitting}
                className="w-full sm:w-auto gap-2 cursor-pointer"
              >
                <RotateCcw size={15} />
                Reset
              </Button>
            )}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto gap-2 cursor-pointer"
            >
              <Save size={15} />
              {isSubmitting
                ? isEdit
                  ? 'Saving...'
                  : 'Creating...'
                : isEdit
                ? 'Save Changes'
                : 'Create Product'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
