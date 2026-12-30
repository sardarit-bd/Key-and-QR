'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Eye,
  Save,
  Loader2,
  Plus,
  Trash2,
  Upload,
  RotateCcw,
  ExternalLink,
  FileText,
  ImageIcon as LucideImageIcon,
  Monitor,
  Tablet,
  Smartphone,
  Type,
  Palette,
  LayoutGrid,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Rocket,
  Undo2,
  AlertTriangle,
} from 'lucide-react';
import Card from '@/components/dashboard/user/dashboard/Card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useHeroDraft,
  useSaveHeroDraft,
  usePublishHeroDraft,
  useResetHeroDraft,
  useResetHeroToDefaults,
  useUploadHeroImage,
  DEFAULT_HERO,
} from '@/hooks/dashboard/useAdminHero';
import useProfileUnsavedGuard from '@/components/dashboard/shared/profile/useProfileUnsavedGuard';
import heroService from '@/services/hero-service/hero.service';
import CategoryIconPicker from '@/components/dashboard/admin/categories/CategoryIconPicker';
import HeroRenderer from '@/components/public/home/HeroRenderer';
import { clampOpacity } from '@/components/public/home/heroMedia.utils';
import {
  ALLOWED_OBJECT_POSITIONS,
  resolveHeroTypography,
  resolveHeroColors,
  resolveHeroButtons,
  resolveHeroSpacing,
  resolveHeroPosition,
  resolveHeroAnimation,
  resolveSafeHex,
} from '@/components/public/home/heroStyle.utils';

const INPUT_CLASS =
  'w-full h-10 px-3 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 transition-colors';
const TEXTAREA_CLASS =
  'w-full px-3 py-2.5 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 transition-colors min-h-[84px]';
const LABEL_CLASS = 'block text-xs font-medium text-muted-foreground mb-1.5';

const TABS = [
  { id: 'content', label: 'Content', icon: FileText },
  { id: 'media', label: 'Media', icon: LucideImageIcon },
  { id: 'typography', label: 'Typography', icon: Type },
  { id: 'colors', label: 'Colors & Buttons', icon: Palette },
  { id: 'layout', label: 'Layout', icon: LayoutGrid },
  { id: 'motion', label: 'Motion & Visibility', icon: Sparkles },
];

function FormField({ label, children, hint, required = false }) {
  return (
    <div className="space-y-1">
      <label className={LABEL_CLASS}>
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

const PRESET_SWATCHES = [
  { name: 'Warm Ivory', value: '#FAF9F7' },
  { name: 'White', value: '#FFFFFF' },
  { name: 'Charcoal', value: '#111827' },
  { name: 'Slate', value: '#4B5563' },
  { name: 'Brand Gold', value: '#C8A06B' },
  { name: 'Obsidian', value: '#000000' },
];

const HEX_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function CmsSelect({ value, onValueChange, options, placeholder = 'Select...' }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-full h-10 bg-background border-border text-sm text-foreground">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ColorInput({ label, value, fallback, onChange }) {
  const safeHex = resolveSafeHex(value, fallback);
  const pickerHex = safeHex.slice(0, 7);
  const isInvalid = Boolean(value && value.trim() && !HEX_RE.test(value.trim()));

  return (
    <div className="space-y-2">
      <label className={LABEL_CLASS}>{label}</label>
      <div className="flex items-center gap-2.5">
        <input
          type="color"
          value={pickerHex}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} picker`}
          className="h-10 w-10 rounded-md border border-border bg-transparent p-0.5 cursor-pointer shrink-0"
        />
        <Input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          maxLength={9}
          placeholder={fallback}
          aria-invalid={isInvalid}
          className={`h-10 font-mono text-xs uppercase ${
            isInvalid ? 'border-destructive focus-visible:ring-destructive/30' : ''
          }`}
        />
      </div>
      {isInvalid && (
        <p className="text-[11px] text-destructive">Use a valid HEX color (e.g. {fallback})</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {PRESET_SWATCHES.map((swatch) => (
          <button
            key={swatch.value}
            type="button"
            title={swatch.name}
            onClick={() => onChange(swatch.value)}
            className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
              (value || '').toLowerCase() === swatch.value.toLowerCase()
                ? 'border-primary ring-1 ring-ring'
                : 'border-border'
            }`}
            style={{ backgroundColor: swatch.value }}
          />
        ))}
      </div>
    </div>
  );
}

function ScaledHeroPreview({ form, previewMode }) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(520);
  const [contentHeight, setContentHeight] = useState(576);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setAvailableWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = contentRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const h = el.offsetHeight;
      if (h > 0) setContentHeight(h);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [previewMode, form]);

  const virtualW = previewMode === 'mobile' ? 390 : previewMode === 'tablet' ? 768 : 1280;
  const maxBoxW =
    previewMode === 'mobile'
      ? Math.min(availableWidth, 340)
      : previewMode === 'tablet'
      ? Math.min(availableWidth, 460)
      : availableWidth;
  const boxW = Math.max(220, Math.floor(maxBoxW));
  const scale = boxW / virtualW;
  const boxH = Math.ceil(contentHeight * scale);

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div
        className="relative overflow-hidden rounded-xl border border-border shadow-inner shrink-0"
        style={{ width: `${boxW}px`, height: `${boxH}px` }}
      >
        <div
          ref={contentRef}
          style={{
            width: `${virtualW}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <HeroRenderer
            config={form}
            viewport={previewMode}
            isMobile={previewMode === 'mobile'}
            isPreview
          />
        </div>
      </div>
    </div>
  );
}

function CollapsibleAdvanced({ title = 'Advanced Settings', children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-border bg-muted/20">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
      >
        <span>{title}</span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && <div className="px-4 pb-4 pt-2 border-t border-border/60 space-y-4">{children}</div>}
    </div>
  );
}

function buildFormFromSnapshot(heroData) {
  return {
    eyebrow: heroData?.eyebrow ?? DEFAULT_HERO.eyebrow,
    title: heroData?.title ?? DEFAULT_HERO.title,
    description: heroData?.description ?? DEFAULT_HERO.description,
    primaryCta: {
      label: heroData?.primaryCta?.label ?? DEFAULT_HERO.primaryCta.label,
      href: heroData?.primaryCta?.href ?? DEFAULT_HERO.primaryCta.href,
    },
    secondaryCta: {
      label: heroData?.secondaryCta?.label ?? DEFAULT_HERO.secondaryCta.label,
      href: heroData?.secondaryCta?.href ?? DEFAULT_HERO.secondaryCta.href,
    },
    heroImage: {
      url: heroData?.heroImage?.url ?? DEFAULT_HERO.heroImage.url,
      publicId: heroData?.heroImage?.publicId ?? '',
      alt: heroData?.heroImage?.alt ?? '',
    },
    mediaType: heroData?.mediaType === 'video' ? 'video' : 'image',
    desktopMedia: {
      url: heroData?.desktopMedia?.url ?? '',
      publicId: heroData?.desktopMedia?.publicId ?? '',
      posterUrl: heroData?.desktopMedia?.posterUrl ?? '',
      alt: heroData?.desktopMedia?.alt ?? '',
      objectFit: heroData?.desktopMedia?.objectFit || 'cover',
      objectPosition: heroData?.desktopMedia?.objectPosition || '80% center',
    },
    mobileMedia: {
      url: heroData?.mobileMedia?.url ?? '',
      publicId: heroData?.mobileMedia?.publicId ?? '',
      posterUrl: heroData?.mobileMedia?.posterUrl ?? '',
      alt: heroData?.mobileMedia?.alt ?? '',
      objectFit: heroData?.mobileMedia?.objectFit || 'cover',
      objectPosition: heroData?.mobileMedia?.objectPosition || '80% center',
    },
    overlay: {
      enabled: heroData?.overlay?.enabled !== undefined ? Boolean(heroData.overlay.enabled) : true,
      opacity: clampOpacity(heroData?.overlay?.opacity, 0.85),
      color: heroData?.overlay?.color || '#FAF9F7',
    },
    layout: {
      textAlign: heroData?.layout?.textAlign || 'left',
      verticalAlign: heroData?.layout?.verticalAlign || 'center',
      position: {
        desktop: (() => {
          const p = resolveHeroPosition(heroData, false);
          return {
            horizontal: p.horizontal,
            vertical: p.vertical,
            offsetX: p.offsetX,
            offsetY: p.offsetY,
            edgePaddingX: p.edgePaddingX,
          };
        })(),
        mobile: (() => {
          const p = resolveHeroPosition(heroData, true);
          return {
            horizontal: p.horizontal,
            vertical: p.vertical,
            offsetX: p.offsetX,
            offsetY: p.offsetY,
            edgePaddingX: p.edgePaddingX,
          };
        })(),
      },
    },
    visibility: {
      showEyebrow:
        heroData?.visibility?.showEyebrow !== undefined ? Boolean(heroData.visibility.showEyebrow) : true,
      showSecondaryCta:
        heroData?.visibility?.showSecondaryCta !== undefined ? Boolean(heroData.visibility.showSecondaryCta) : true,
      showFeatures:
        heroData?.visibility?.showFeatures !== undefined ? Boolean(heroData.visibility.showFeatures) : true,
    },
    typography: resolveHeroTypography(heroData),
    colors: resolveHeroColors(heroData),
    buttons: resolveHeroButtons(heroData),
    spacing: resolveHeroSpacing(heroData),
    animation: resolveHeroAnimation(heroData),
    features:
      Array.isArray(heroData?.features) && heroData.features.length > 0
        ? heroData.features.map((f, i) => ({
            icon: f.icon || 'Sparkles',
            title: f.title || '',
            description: f.description || '',
            enabled: f.enabled !== false,
            order: f.order ?? i + 1,
          }))
        : DEFAULT_HERO.features.map((f, i) => ({ ...f, order: i + 1 })),
    enabled: heroData?.enabled !== false,
  };
}

export default function AdminHeroPage() {
  const { data: draftEnvelope, isLoading, isError, error, refetch } = useHeroDraft();
  const saveDraftMutation = useSaveHeroDraft();
  const publishMutation = usePublishHeroDraft();
  const resetDraftMutation = useResetHeroDraft();
  const resetDefaultsMutation = useResetHeroToDefaults();
  const uploadImage = useUploadHeroImage();

  const [activeTab, setActiveTab] = useState('content');
  const [form, setForm] = useState(null);
  const [loadedSerialized, setLoadedSerialized] = useState('');
  const [confirmModal, setConfirmModal] = useState(null); // 'publish' | 'resetDraft' | 'resetDefaults' | null
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [previewMode, setPreviewMode] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [positionViewport, setPositionViewport] = useState('desktop'); // 'desktop' | 'mobile'

  useEffect(() => {
    if (!form && draftEnvelope?.draft) {
      const initial = buildFormFromSnapshot(draftEnvelope.draft);
      setForm(initial);
      setLoadedSerialized(JSON.stringify(initial));
    }
  }, [draftEnvelope, form]);

  const hasUnsavedChanges = useMemo(() => {
    if (!form || !loadedSerialized) return false;
    return JSON.stringify(form) !== loadedSerialized;
  }, [form, loadedSerialized]);

  useProfileUnsavedGuard(true, hasUnsavedChanges);

  const setField = useCallback((field) => (val) => {
    setForm((prev) => (prev ? { ...prev, [field]: val } : prev));
  }, []);

  const setNested = useCallback((section, key, val) => {
    setForm((prev) => (prev ? { ...prev, [section]: { ...prev[section], [key]: val } } : prev));
  }, []);

  const setFeature = useCallback((index, updated) => {
    setForm((prev) => {
      if (!prev) return prev;
      const features = [...prev.features];
      features[index] = updated;
      return { ...prev, features };
    });
  }, []);

  const moveFeature = useCallback((index, direction) => {
    setForm((prev) => {
      if (!prev) return prev;
      const target = index + direction;
      if (target < 0 || target >= prev.features.length) return prev;
      const next = [...prev.features];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, features: next.map((f, i) => ({ ...f, order: i + 1 })) };
    });
  }, []);

  const addFeature = useCallback(() => {
    setForm((prev) => {
      if (!prev) return prev;
      if (prev.features.length >= 8) {
        toast.error('Maximum of 8 features allowed');
        return prev;
      }
      return {
        ...prev,
        features: [
          ...prev.features,
          { icon: 'Sparkles', title: '', description: '', enabled: true, order: prev.features.length + 1 },
        ],
      };
    });
  }, []);

  const removeFeature = useCallback((index) => {
    setForm((prev) => (prev ? { ...prev, features: prev.features.filter((_, i) => i !== index) } : prev));
  }, []);

  const handleMediaSlotUpload = async (slot, kind, e, field = 'url') => {
    const file = e.target.files?.[0];
    if (!file || uploadingSlot) return;

    const slotKey = `${slot}_${kind}_${field}`;
    setUploadingSlot(slotKey);
    setVideoProgress(0);
    try {
      if (kind === 'video') {
        const result = await heroService.uploadHeroVideo(file, {
          folder: 'hero/videos',
          onProgress: (pct) => setVideoProgress(pct),
        });
        setForm((prev) =>
          prev
            ? { ...prev, [slot]: { ...prev[slot], url: result.url, publicId: result.publicId || '' } }
            : prev
        );
        toast.success(
          result.serverSizeEnforcement
            ? 'Video uploaded (server-enforced 50 MB limit).'
            : 'Video uploaded (frontend-enforced 50 MB limit).'
        );
      } else {
        if (!file.type.startsWith('image/')) {
          toast.error('Please upload an image file (PNG, JPG, WebP)');
          return;
        }
        const result = await uploadImage.mutateAsync(file);
        setForm((prev) => {
          if (!prev) return prev;
          const nextSlot =
            field === 'posterUrl'
              ? { ...prev[slot], posterUrl: result.url }
              : { ...prev[slot], url: result.url, publicId: result.publicId || '' };
          const next = { ...prev, [slot]: nextSlot };
          if (slot === 'desktopMedia' && field === 'url') {
            next.heroImage = { ...prev.heroImage, url: result.url, publicId: result.publicId || '' };
          }
          return next;
        });
        toast.success(field === 'posterUrl' ? 'Poster image uploaded' : 'Image uploaded successfully');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Upload failed');
    } finally {
      setUploadingSlot(null);
      setVideoProgress(0);
      if (e.target) e.target.value = '';
    }
  };

  const handleResetDefaultMedia = () => {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            mediaType: 'image',
            heroImage: { url: '/hero/hero-bg.webp', publicId: '', alt: 'Luxury QR keychain memory charm' },
            desktopMedia: { ...prev.desktopMedia, url: '', publicId: '', posterUrl: '' },
            mobileMedia: { ...prev.mobileMedia, url: '', publicId: '', posterUrl: '' },
          }
        : prev
    );
    toast.success('Reset to default hero image');
  };

  const buildHeroPayload = (src) => ({
    eyebrow: src.eyebrow,
    title: src.title,
    description: src.description,
    primaryCta: src.primaryCta,
    secondaryCta: src.secondaryCta,
    heroImage: src.heroImage,
    mediaType: src.mediaType,
    desktopMedia: src.desktopMedia,
    mobileMedia: src.mobileMedia,
    overlay: {
      enabled: Boolean(src.overlay?.enabled),
      opacity: clampOpacity(src.overlay?.opacity, 0.85),
      color: src.overlay?.color || '#FAF9F7',
    },
    layout: src.layout,
    visibility: src.visibility,
    typography: src.typography,
    colors: src.colors,
    buttons: src.buttons,
    spacing: src.spacing,
    animation: src.animation,
    features: src.features.map((f, i) => ({
      icon: f.icon || 'Sparkles',
      title: f.title || '',
      description: f.description || '',
      enabled: f.enabled !== false,
      order: i + 1,
    })),
    enabled: src.enabled !== false,
  });

  const handleSaveDraft = async () => {
    if (!form || isSaving || uploadingSlot) return;
    setIsSaving(true);
    try {
      const payload = buildHeroPayload(form);
      const saved = await saveDraftMutation.mutateAsync({
        payload,
        expectedVersion: draftEnvelope?.version ?? null,
      });
      const synced = buildFormFromSnapshot(saved?.draft || payload);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      toast.success('Draft saved (public homepage unchanged)');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to save draft');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmPublish = async () => {
    setConfirmModal(null);
    setIsSaving(true);
    try {
      if (hasUnsavedChanges) {
        await saveDraftMutation.mutateAsync({
          payload: buildHeroPayload(form),
          expectedVersion: draftEnvelope?.version ?? null,
        });
      }
      const published = await publishMutation.mutateAsync();
      const synced = buildFormFromSnapshot(published?.published || form);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      toast.success('Homepage Hero published live!');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to publish hero');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmResetDraft = async () => {
    setConfirmModal(null);
    setIsSaving(true);
    try {
      const resetRes = await resetDraftMutation.mutateAsync();
      const synced = buildFormFromSnapshot(resetRes?.draft || resetRes?.published);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      toast.success('Draft restored to last published configuration');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to reset draft');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmResetDefaults = async () => {
    setConfirmModal(null);
    setIsSaving(true);
    try {
      const resetRes = await resetDefaultsMutation.mutateAsync();
      const synced = buildFormFromSnapshot(resetRes?.draft);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      toast.success('Draft reset to system defaults (not published yet)');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to reset to defaults');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && !form) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 animate-pulse space-y-6">
        <div className="h-10 bg-card rounded-xl border border-border w-72" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 bg-card rounded-xl border border-border" />
          <div className="lg:col-span-5 h-96 bg-card rounded-xl border border-border" />
        </div>
      </div>
    );
  }

  if (isError && !form) {
    return (
      <div className="min-h-[70vh] p-4 flex items-center justify-center">
        <Card className="max-w-md w-full p-8 text-center space-y-4">
          <h2 className="text-lg font-bold text-foreground">Failed to Load Homepage Hero</h2>
          <p className="text-xs text-muted-foreground">{error?.message || 'Could not fetch CMS data.'}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 bg-primary text-primary-foreground font-medium rounded-md hover:bg-primary/90 text-sm cursor-pointer"
          >
            Retry
          </button>
        </Card>
      </div>
    );
  }

  if (!form) return null;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-24">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Homepage Hero CMS
            </h1>
            {hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-warning-border bg-warning-subtle px-2.5 py-0.5 text-[11px] font-medium text-warning">
                Unsaved Changes
              </span>
            ) : draftEnvelope?.hasUnpublishedChanges ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                Draft Saved
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Published
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {draftEnvelope?.publishedAt
              ? `Last published ${new Date(draftEnvelope.publishedAt).toLocaleString()}`
              : 'Visual editor for hero content, media, typography, colors, layout, and motion.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-card text-xs font-medium text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.enabled !== false}
              onChange={(e) => setField('enabled')(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
            />
            <span>{form.enabled !== false ? 'Hero Active' : 'Hero Hidden'}</span>
          </label>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-medium transition-colors"
          >
            <ExternalLink size={14} /> View Live
          </a>

          <button
            type="button"
            onClick={() => setConfirmModal('resetDraft')}
            disabled={isSaving || (!draftEnvelope?.hasUnpublishedChanges && !hasUnsavedChanges)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Undo2 size={14} /> Reset Draft
          </button>

          <button
            type="button"
            onClick={() => setConfirmModal('resetDefaults')}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-destructive/30 bg-destructive/10 hover:bg-destructive hover:text-destructive-foreground text-destructive text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset All to Defaults
          </button>

          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isSaving || Boolean(uploadingSlot)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmModal('publish')}
            disabled={isSaving || Boolean(uploadingSlot)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs sm:text-sm font-medium hover:bg-primary/90 shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Rocket size={14} />
            <span>Publish</span>
          </button>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-md text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              activeTab === id
                ? 'border-primary text-foreground bg-muted/40'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/20'
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Editor + Sticky Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Active Tab Panel */}
        <div className="lg:col-span-7 space-y-6">
          {/* TAB 1: CONTENT */}
          {activeTab === 'content' && (
            <>
              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <h2 className="text-sm font-semibold text-foreground">Hero Copy</h2>
                <FormField label="Eyebrow Badge">
                  <input
                    type="text"
                    value={form.eyebrow}
                    onChange={(e) => setField('eyebrow')(e.target.value)}
                    maxLength={200}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField label="Headline" required>
                  <textarea
                    value={form.title}
                    onChange={(e) => setField('title')(e.target.value)}
                    maxLength={300}
                    rows={2}
                    className={TEXTAREA_CLASS}
                  />
                </FormField>
                <FormField label="Description">
                  <textarea
                    value={form.description}
                    onChange={(e) => setField('description')(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    className={TEXTAREA_CLASS}
                  />
                </FormField>
              </Card>

              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <h2 className="text-sm font-semibold text-foreground">Call to Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
                    <p className="text-xs font-semibold text-foreground">Primary Button</p>
                    <FormField label="Label">
                      <input
                        type="text"
                        value={form.primaryCta?.label || ''}
                        onChange={(e) => setNested('primaryCta', 'label', e.target.value)}
                        maxLength={100}
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Link">
                      <input
                        type="text"
                        value={form.primaryCta?.href || ''}
                        onChange={(e) => setNested('primaryCta', 'href', e.target.value)}
                        maxLength={500}
                        className={INPUT_CLASS}
                      />
                    </FormField>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
                    <p className="text-xs font-semibold text-foreground">Secondary Button</p>
                    <FormField label="Label">
                      <input
                        type="text"
                        value={form.secondaryCta?.label || ''}
                        onChange={(e) => setNested('secondaryCta', 'label', e.target.value)}
                        maxLength={100}
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Link">
                      <input
                        type="text"
                        value={form.secondaryCta?.href || ''}
                        onChange={(e) => setNested('secondaryCta', 'href', e.target.value)}
                        maxLength={500}
                        className={INPUT_CLASS}
                      />
                    </FormField>
                  </div>
                </div>
              </Card>

              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Feature Highlights</h2>
                  <button
                    type="button"
                    onClick={addFeature}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-medium cursor-pointer"
                  >
                    <Plus size={14} /> Add Feature
                  </button>
                </div>
                <div className="space-y-3">
                  {form.features.map((feat, idx) => (
                    <div key={feat._id || idx} className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                        <span className="text-xs font-semibold text-foreground">
                          #{idx + 1} {feat.title || 'Untitled Feature'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveFeature(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move feature up"
                            className="p-1 rounded border border-border bg-card hover:bg-muted disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFeature(idx, 1)}
                            disabled={idx === form.features.length - 1}
                            aria-label="Move feature down"
                            className="p-1 rounded border border-border bg-card hover:bg-muted disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground ml-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={feat.enabled !== false}
                              onChange={(e) => setFeature(idx, { ...feat, enabled: e.target.checked })}
                              className="h-3.5 w-3.5 accent-primary cursor-pointer"
                            />
                            Visible
                          </label>
                          {form.features.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeFeature(idx)}
                              aria-label="Remove feature"
                              className="p-1 rounded text-muted-foreground hover:text-destructive cursor-pointer ml-1"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS}>Icon</label>
                          <CategoryIconPicker
                            value={feat.icon || 'Sparkles'}
                            onSelect={(name) => setFeature(idx, { ...feat, icon: name || 'Sparkles' })}
                            color={form.colors?.eyebrow || '#C8A06B'}
                          />
                        </div>
                        <FormField label="Title" required>
                          <input
                            type="text"
                            value={feat.title || ''}
                            onChange={(e) => setFeature(idx, { ...feat, title: e.target.value })}
                            maxLength={150}
                            className={INPUT_CLASS}
                          />
                        </FormField>
                      </div>
                      <FormField label="Description (Optional)">
                        <input
                          type="text"
                          value={feat.description || ''}
                          onChange={(e) => setFeature(idx, { ...feat, description: e.target.value })}
                          maxLength={300}
                          className={INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {/* TAB 2: MEDIA */}
          {activeTab === 'media' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
                <h2 className="text-sm font-semibold text-foreground">Background Media</h2>
                <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5 text-xs">
                  {['image', 'video'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setField('mediaType')(mode)}
                      className={`px-3 py-1 rounded font-medium capitalize cursor-pointer ${
                        form.mediaType === mode
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'desktopMedia', label: 'Desktop Media', emptyText: 'Uses default Hero image' },
                  { key: 'mobileMedia', label: 'Mobile Media (Optional)', emptyText: 'Falls back to Desktop media' },
                ].map(({ key, label, emptyText }) => {
                  const slot = form[key] || {};
                  const displayUrl =
                    slot.url || (key === 'desktopMedia' && form.mediaType === 'image' ? form.heroImage?.url : '');
                  const isSlotUploading = uploadingSlot?.startsWith(`${key}_`);
                  return (
                    <div key={key} className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                      <p className="text-xs font-semibold text-foreground">{label}</p>
                      {displayUrl ? (
                        form.mediaType === 'video' && slot.url ? (
                          <video
                            src={slot.url}
                            poster={slot.posterUrl || undefined}
                            muted
                            playsInline
                            controls
                            className="w-full h-32 rounded-lg object-cover bg-black/10 border border-border"
                          />
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={displayUrl}
                            alt={slot.alt || form.heroImage?.alt || label}
                            className="w-full h-32 rounded-lg object-cover border border-border"
                          />
                        )
                      ) : (
                        <div className="w-full h-32 rounded-lg border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground text-center px-3">
                          {emptyText}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 cursor-pointer">
                          {isSlotUploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                          {isSlotUploading
                            ? form.mediaType === 'video'
                              ? `Uploading ${videoProgress}%`
                              : 'Uploading…'
                            : form.mediaType === 'video'
                            ? 'Upload Video'
                            : 'Upload Image'}
                          <input
                            type="file"
                            accept={form.mediaType === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                            onChange={(e) => handleMediaSlotUpload(key, form.mediaType, e, 'url')}
                            disabled={Boolean(uploadingSlot)}
                            className="hidden"
                          />
                        </label>

                        {form.mediaType === 'video' && (
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-medium cursor-pointer">
                            <Upload size={12} /> Poster
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleMediaSlotUpload(key, 'image', e, 'posterUrl')}
                              disabled={Boolean(uploadingSlot)}
                              className="hidden"
                            />
                          </label>
                        )}

                        {slot.url && (
                          <button
                            type="button"
                            onClick={() => setNested(key, 'url', '')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-destructive/30 text-destructive text-xs font-medium hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <FormField label="Fit">
                          <CmsSelect
                            value={slot.objectFit || 'cover'}
                            onValueChange={(v) => setNested(key, 'objectFit', v)}
                            options={[
                              { value: 'cover', label: 'Cover' },
                              { value: 'contain', label: 'Contain' },
                            ]}
                          />
                        </FormField>
                        <FormField label="Focal Point">
                          <CmsSelect
                            value={slot.objectPosition || '80% center'}
                            onValueChange={(v) => setNested(key, 'objectPosition', v)}
                            options={ALLOWED_OBJECT_POSITIONS.map((pos) => ({ value: pos, label: pos }))}
                          />
                        </FormField>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-border/60">
                <div className="flex-1">
                  <FormField label="Image Alt Description">
                    <input
                      type="text"
                      value={form.heroImage?.alt || ''}
                      onChange={(e) => setNested('heroImage', 'alt', e.target.value)}
                      maxLength={300}
                      className={INPUT_CLASS}
                    />
                  </FormField>
                </div>
                <button
                  type="button"
                  onClick={handleResetDefaultMedia}
                  className="h-10 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-medium cursor-pointer shrink-0"
                >
                  <RotateCcw size={13} /> Reset Default Media
                </button>
              </div>
            </Card>
          )}

          {/* TAB 3: TYPOGRAPHY */}
          {activeTab === 'typography' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
              <h2 className="text-sm font-semibold text-foreground">Typography</h2>
              <FormField label="Font Family">
                <CmsSelect
                  value={form.typography.fontFamily}
                  onValueChange={(v) => setNested('typography', 'fontFamily', v)}
                  options={[
                    { value: 'inter', label: 'Inter (Modern Sans)' },
                    { value: 'playfair', label: 'Playfair Display (Editorial Serif)' },
                    { value: 'cormorant', label: 'Cormorant Garamond (Luxury Serif)' },
                  ]}
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField label="Headline Desktop Size">
                  <CmsSelect
                    value={form.typography.headline.sizeDesktop}
                    onValueChange={(v) =>
                      setNested('typography', 'headline', { ...form.typography.headline, sizeDesktop: v })
                    }
                    options={[
                      { value: 'md', label: 'Medium' },
                      { value: 'lg', label: 'Large' },
                      { value: 'xl', label: 'Extra Large' },
                      { value: '2xl', label: '2XL' },
                    ]}
                  />
                </FormField>
                <FormField label="Headline Mobile Size">
                  <CmsSelect
                    value={form.typography.headline.sizeMobile}
                    onValueChange={(v) =>
                      setNested('typography', 'headline', { ...form.typography.headline, sizeMobile: v })
                    }
                    options={[
                      { value: 'sm', label: 'Small' },
                      { value: 'md', label: 'Medium' },
                      { value: 'lg', label: 'Large' },
                      { value: 'xl', label: 'Extra Large' },
                    ]}
                  />
                </FormField>
                <FormField label="Headline Weight">
                  <CmsSelect
                    value={form.typography.headline.weight}
                    onValueChange={(v) =>
                      setNested('typography', 'headline', { ...form.typography.headline, weight: v })
                    }
                    options={[
                      { value: 'normal', label: 'Normal' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'semibold', label: 'Semibold' },
                      { value: 'bold', label: 'Bold' },
                    ]}
                  />
                </FormField>
              </div>

              <CollapsibleAdvanced title="Advanced Typography (Line Height, Tracking, Transform)">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="Headline Line Height">
                    <CmsSelect
                      value={form.typography.headline.lineHeight}
                      onValueChange={(v) =>
                        setNested('typography', 'headline', { ...form.typography.headline, lineHeight: v })
                      }
                      options={[
                        { value: 'tight', label: 'Tight' },
                        { value: 'snug', label: 'Snug' },
                        { value: 'normal', label: 'Normal' },
                        { value: 'relaxed', label: 'Relaxed' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Headline Tracking">
                    <CmsSelect
                      value={form.typography.headline.letterSpacing}
                      onValueChange={(v) =>
                        setNested('typography', 'headline', { ...form.typography.headline, letterSpacing: v })
                      }
                      options={[
                        { value: 'tight', label: 'Tight' },
                        { value: 'normal', label: 'Normal' },
                        { value: 'wide', label: 'Wide' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Headline Transform">
                    <CmsSelect
                      value={form.typography.headline.transform}
                      onValueChange={(v) =>
                        setNested('typography', 'headline', { ...form.typography.headline, transform: v })
                      }
                      options={[
                        { value: 'none', label: 'None' },
                        { value: 'uppercase', label: 'Uppercase' },
                        { value: 'capitalize', label: 'Capitalize' },
                      ]}
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="Description Desktop">
                    <CmsSelect
                      value={form.typography.description.sizeDesktop}
                      onValueChange={(v) =>
                        setNested('typography', 'description', { ...form.typography.description, sizeDesktop: v })
                      }
                      options={[
                        { value: 'sm', label: 'Small' },
                        { value: 'md', label: 'Medium' },
                        { value: 'lg', label: 'Large' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Description Mobile">
                    <CmsSelect
                      value={form.typography.description.sizeMobile}
                      onValueChange={(v) =>
                        setNested('typography', 'description', { ...form.typography.description, sizeMobile: v })
                      }
                      options={[
                        { value: 'xs', label: 'XS' },
                        { value: 'sm', label: 'Small' },
                        { value: 'md', label: 'Medium' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Eyebrow Size">
                    <CmsSelect
                      value={form.typography.eyebrow.size}
                      onValueChange={(v) =>
                        setNested('typography', 'eyebrow', { ...form.typography.eyebrow, size: v })
                      }
                      options={[
                        { value: 'xs', label: 'XS' },
                        { value: 'sm', label: 'Small' },
                      ]}
                    />
                  </FormField>
                </div>
              </CollapsibleAdvanced>
            </Card>
          )}

          {/* TAB 4: COLORS & BUTTONS */}
          {activeTab === 'colors' && (
            <>
              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <h2 className="text-sm font-semibold text-foreground">Colors &amp; Overlay</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ColorInput label="Section Background" value={form.colors.sectionBg} fallback="#FAF9F7" onChange={(v) => setNested('colors', 'sectionBg', v)} />
                  <ColorInput label="Eyebrow Color" value={form.colors.eyebrow} fallback="#C8A06B" onChange={(v) => setNested('colors', 'eyebrow', v)} />
                  <ColorInput label="Headline Color" value={form.colors.headline} fallback="#111827" onChange={(v) => setNested('colors', 'headline', v)} />
                  <ColorInput label="Description Color" value={form.colors.description} fallback="#4B5563" onChange={(v) => setNested('colors', 'description', v)} />
                  <ColorInput label="Feature Title Color" value={form.colors.featureTitle} fallback="#111827" onChange={(v) => setNested('colors', 'featureTitle', v)} />
                  <ColorInput label="Feature Icon Color" value={form.colors.featureIcon} fallback="#000000" onChange={(v) => setNested('colors', 'featureIcon', v)} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-border/60">
                  <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer self-center">
                    <input
                      type="checkbox"
                      checked={Boolean(form.overlay?.enabled)}
                      onChange={(e) => setNested('overlay', 'enabled', e.target.checked)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    Enable Overlay
                  </label>
                  <FormField label={`Overlay Opacity (${Math.round((form.overlay?.opacity ?? 0.85) * 100)}%)`}>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={form.overlay?.opacity ?? 0.85}
                      onChange={(e) => setNested('overlay', 'opacity', clampOpacity(e.target.value, 0.85))}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </FormField>
                  <ColorInput label="Overlay Color" value={form.overlay?.color} fallback="#FAF9F7" onChange={(v) => setNested('overlay', 'color', v)} />
                </div>
              </Card>

              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <h2 className="text-sm font-semibold text-foreground">Button Styles</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="Button Size">
                    <CmsSelect
                      value={form.buttons.size}
                      onValueChange={(v) => setNested('buttons', 'size', v)}
                      options={[
                        { value: 'sm', label: 'Small' },
                        { value: 'md', label: 'Medium' },
                        { value: 'lg', label: 'Large' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Border Radius">
                    <CmsSelect
                      value={form.buttons.radius}
                      onValueChange={(v) => setNested('buttons', 'radius', v)}
                      options={[
                        { value: 'none', label: 'Square' },
                        { value: 'sm', label: 'Small' },
                        { value: 'md', label: 'Medium' },
                        { value: 'lg', label: 'Large' },
                        { value: 'full', label: 'Pill' },
                      ]}
                    />
                  </FormField>
                  <FormField label={`Button Gap (${form.buttons.gap}px)`}>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      step={2}
                      value={form.buttons.gap}
                      onChange={(e) => setNested('buttons', 'gap', Number(e.target.value))}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 gap-4 pt-2 border-t border-border/60">
                  {[
                    {
                      key: 'primary',
                      title: 'Primary Button',
                      defaults: { bg: '#111827', text: '#FFFFFF', border: '#111827' },
                    },
                    {
                      key: 'secondary',
                      title: 'Secondary Button',
                      defaults: { bg: '#FFFFFF00', text: '#1F2937', border: '#D1D5DB' },
                    },
                  ].map(({ key, title, defaults }) => {
                    const btn = form.buttons[key];
                    const updateBtn = (patch) =>
                      setNested('buttons', key, { ...btn, ...patch });
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-border bg-muted/20 p-4 space-y-4"
                      >
                        <p className="text-xs font-semibold text-foreground">{title}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <ColorInput
                            label="Background Color"
                            value={btn.bg}
                            fallback={defaults.bg}
                            onChange={(v) => updateBtn({ bg: v })}
                          />
                          <ColorInput
                            label="Text Color"
                            value={btn.text}
                            fallback={defaults.text}
                            onChange={(v) => updateBtn({ text: v })}
                          />
                          <ColorInput
                            label="Border Color"
                            value={btn.border}
                            fallback={defaults.border}
                            onChange={(v) => updateBtn({ border: v })}
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/50">
                          <FormField label="Border Style">
                            <CmsSelect
                              value={btn.borderStyle || 'solid'}
                              onValueChange={(v) => updateBtn({ borderStyle: v })}
                              options={[
                                { value: 'none', label: 'None' },
                                { value: 'solid', label: 'Solid' },
                                { value: 'dashed', label: 'Dashed' },
                                { value: 'dotted', label: 'Dotted' },
                              ]}
                            />
                          </FormField>
                          <FormField label={`Border Width (${btn.borderWidth ?? 1}px)`}>
                            <div className="flex items-center gap-3">
                              <input
                                type="range"
                                min={0}
                                max={6}
                                step={1}
                                value={btn.borderWidth ?? 1}
                                disabled={btn.borderStyle === 'none'}
                                onChange={(e) => updateBtn({ borderWidth: Number(e.target.value) })}
                                className="flex-1 accent-primary cursor-pointer disabled:opacity-40"
                              />
                              <Input
                                type="number"
                                min={0}
                                max={6}
                                value={btn.borderWidth ?? 1}
                                disabled={btn.borderStyle === 'none'}
                                onChange={(e) =>
                                  updateBtn({
                                    borderWidth: Math.min(6, Math.max(0, Number(e.target.value) || 0)),
                                  })
                                }
                                className="w-16 h-9 text-center font-mono text-xs"
                              />
                            </div>
                          </FormField>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          )}

          {/* TAB 5: LAYOUT & RESPONSIVE */}
          {activeTab === 'layout' && (() => {
            const activePos = form.layout.position?.[positionViewport] || {
              horizontal: form.layout.textAlign || 'left',
              vertical: form.layout.verticalAlign || 'center',
              offsetX: 0,
              offsetY: 0,
              edgePaddingX: 0,
            };
            const updatePosition = (patch) => {
              const nextViewportPos = { ...activePos, ...patch };
              setForm((prev) => ({
                ...prev,
                layout: {
                  ...prev.layout,
                  position: {
                    ...(prev.layout.position || {}),
                    [positionViewport]: nextViewportPos,
                  },
                },
              }));
            };

            return (
              <>
                <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">Content Position</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Positions the complete Hero content group (eyebrow, headline, description, CTAs &amp; features) together.
                      </p>
                    </div>
                    <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5 text-xs">
                      {[
                        { id: 'desktop', label: 'Desktop', icon: Monitor },
                        { id: 'mobile', label: 'Mobile', icon: Smartphone },
                      ].map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setPositionViewport(id);
                            setPreviewMode(id);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-medium cursor-pointer ${
                            positionViewport === id
                              ? 'bg-primary text-primary-foreground'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <Icon size={12} /> {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Horizontal Position">
                      <CmsSelect
                        value={activePos.horizontal}
                        onValueChange={(v) => updatePosition({ horizontal: v })}
                        options={[
                          { value: 'left', label: 'Left' },
                          { value: 'center', label: 'Center' },
                          { value: 'right', label: 'Right' },
                          { value: 'custom', label: 'Custom Offset (X)' },
                        ]}
                      />
                    </FormField>
                    <FormField label="Vertical Position">
                      <CmsSelect
                        value={activePos.vertical}
                        onValueChange={(v) => updatePosition({ vertical: v })}
                        options={[
                          { value: 'top', label: 'Top' },
                          { value: 'center', label: 'Center' },
                          { value: 'bottom', label: 'Bottom' },
                          { value: 'custom', label: 'Custom Offset (Y)' },
                        ]}
                      />
                    </FormField>
                  </div>

                  {(activePos.horizontal === 'custom' || activePos.vertical === 'custom') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border bg-muted/20 p-4">
                      {activePos.horizontal === 'custom' && (
                        <FormField label={`Horizontal Offset X (${activePos.offsetX}%)`}>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min={-35}
                              max={35}
                              step={1}
                              value={activePos.offsetX}
                              onChange={(e) => updatePosition({ offsetX: Number(e.target.value) })}
                              className="flex-1 accent-primary cursor-pointer"
                            />
                            <Input
                              type="number"
                              min={-35}
                              max={35}
                              value={activePos.offsetX}
                              onChange={(e) =>
                                updatePosition({
                                  offsetX: Math.min(35, Math.max(-35, Number(e.target.value) || 0)),
                                })
                              }
                              className="w-16 h-9 text-center font-mono text-xs"
                            />
                          </div>
                        </FormField>
                      )}
                      {activePos.vertical === 'custom' && (
                        <FormField label={`Vertical Offset Y (${activePos.offsetY}%)`}>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min={-35}
                              max={35}
                              step={1}
                              value={activePos.offsetY}
                              onChange={(e) => updatePosition({ offsetY: Number(e.target.value) })}
                              className="flex-1 accent-primary cursor-pointer"
                            />
                            <Input
                              type="number"
                              min={-35}
                              max={35}
                              value={activePos.offsetY}
                              onChange={(e) =>
                                updatePosition({
                                  offsetY: Math.min(35, Math.max(-35, Number(e.target.value) || 0)),
                                })
                              }
                              className="w-16 h-9 text-center font-mono text-xs"
                            />
                          </div>
                        </FormField>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                    <FormField label="Text &amp; CTA Alignment">
                      <CmsSelect
                        value={form.layout.textAlign}
                        onValueChange={(v) => setNested('layout', 'textAlign', v)}
                        options={[
                          { value: 'left', label: 'Left' },
                          { value: 'center', label: 'Center' },
                          { value: 'right', label: 'Right' },
                        ]}
                      />
                    </FormField>
                    <FormField label={`Safe Edge Spacing (${activePos.edgePaddingX}px)`} hint="0 uses default responsive container padding.">
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={160}
                          step={4}
                          value={activePos.edgePaddingX}
                          onChange={(e) => updatePosition({ edgePaddingX: Number(e.target.value) })}
                          className="flex-1 accent-primary cursor-pointer"
                        />
                        <Input
                          type="number"
                          min={0}
                          max={160}
                          value={activePos.edgePaddingX}
                          onChange={(e) =>
                            updatePosition({
                              edgePaddingX: Math.min(160, Math.max(0, Number(e.target.value) || 0)),
                            })
                          }
                          className="w-16 h-9 text-center font-mono text-xs"
                        />
                      </div>
                    </FormField>
                  </div>
                </Card>

                <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Vertical Spacing</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Control independent top and bottom spacing (0–300px) between the Hero edges and content group for each viewport.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {[
                      {
                        label: 'Desktop',
                        icon: Monitor,
                        topKey: 'paddingTopDesktop',
                        bottomKey: 'paddingBottomDesktop',
                        previewTarget: 'desktop',
                      },
                      {
                        label: 'Tablet',
                        icon: Tablet,
                        topKey: 'paddingTopTablet',
                        bottomKey: 'paddingBottomTablet',
                        previewTarget: 'tablet',
                      },
                      {
                        label: 'Mobile',
                        icon: Smartphone,
                        topKey: 'paddingTopMobile',
                        bottomKey: 'paddingBottomMobile',
                        previewTarget: 'mobile',
                      },
                    ].map(({ label, icon: Icon, topKey, bottomKey, previewTarget }) => (
                      <div
                        key={label}
                        className="rounded-xl border border-border bg-muted/20 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <Icon size={13} className="text-muted-foreground" /> {label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewMode(previewTarget)}
                            className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                          >
                            Preview {label}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField label={`Top Spacing (${form.spacing[topKey]}px)`}>
                            <div className="flex items-center gap-3">
                              <input
                                type="range"
                                min={0}
                                max={300}
                                step={4}
                                value={form.spacing[topKey]}
                                onChange={(e) => setNested('spacing', topKey, Number(e.target.value))}
                                className="flex-1 accent-primary cursor-pointer"
                              />
                              <Input
                                type="number"
                                min={0}
                                max={300}
                                value={form.spacing[topKey]}
                                onChange={(e) =>
                                  setNested(
                                    'spacing',
                                    topKey,
                                    Math.min(300, Math.max(0, Number(e.target.value) || 0))
                                  )
                                }
                                className="w-16 h-9 text-center font-mono text-xs"
                              />
                            </div>
                          </FormField>
                          <FormField label={`Bottom Spacing (${form.spacing[bottomKey]}px)`}>
                            <div className="flex items-center gap-3">
                              <input
                                type="range"
                                min={0}
                                max={300}
                                step={4}
                                value={form.spacing[bottomKey]}
                                onChange={(e) => setNested('spacing', bottomKey, Number(e.target.value))}
                                className="flex-1 accent-primary cursor-pointer"
                              />
                              <Input
                                type="number"
                                min={0}
                                max={300}
                                value={form.spacing[bottomKey]}
                                onChange={(e) =>
                                  setNested(
                                    'spacing',
                                    bottomKey,
                                    Math.min(300, Math.max(0, Number(e.target.value) || 0))
                                  )
                                }
                                className="w-16 h-9 text-center font-mono text-xs"
                              />
                            </div>
                          </FormField>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
                  <h2 className="text-sm font-semibold text-foreground">Dimensions &amp; Spacing</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label={`Content Container Width (${form.spacing.contentWidth}%)`}>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={40}
                          max={100}
                          step={2}
                          value={form.spacing.contentWidth}
                          onChange={(e) => setNested('spacing', 'contentWidth', Number(e.target.value))}
                          className="flex-1 accent-primary cursor-pointer"
                        />
                        <Input
                          type="number"
                          min={40}
                          max={100}
                          value={form.spacing.contentWidth}
                          onChange={(e) =>
                            setNested(
                              'spacing',
                              'contentWidth',
                              Math.min(100, Math.max(40, Number(e.target.value) || 100))
                            )
                          }
                          className="w-16 h-9 text-center font-mono text-xs"
                        />
                      </div>
                    </FormField>
                    <FormField label={`Content Max Width (${form.spacing.contentMaxWidth}px)`}>
                      <input type="range" min={320} max={1200} step={10} value={form.spacing.contentMaxWidth} onChange={(e) => setNested('spacing', 'contentMaxWidth', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                    </FormField>
                    <FormField label={`Desktop Min Height (${form.spacing.minHeightDesktop}vh)`}>
                      <input type="range" min={40} max={100} value={form.spacing.minHeightDesktop} onChange={(e) => setNested('spacing', 'minHeightDesktop', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                    </FormField>
                    <FormField label={`Mobile Min Height (${form.spacing.minHeightMobile}vh)`}>
                      <input type="range" min={40} max={100} value={form.spacing.minHeightMobile} onChange={(e) => setNested('spacing', 'minHeightMobile', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                    </FormField>
                    <FormField label={`Content Gap (${form.spacing.contentGap}px)`}>
                      <input type="range" min={8} max={64} step={2} value={form.spacing.contentGap} onChange={(e) => setNested('spacing', 'contentGap', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                    </FormField>
                  </div>
                </Card>
              </>
            );
          })()}

          {/* TAB 6: MOTION & VISIBILITY */}
          {activeTab === 'motion' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
              <h2 className="text-sm font-semibold text-foreground">Motion &amp; Visibility</h2>

              <div className="space-y-4">
                <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.animation.enabled)}
                    onChange={(e) => setNested('animation', 'enabled', e.target.checked)}
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                  Enable Entrance Animations (respects prefers-reduced-motion)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="Animation Preset">
                    <CmsSelect
                      value={form.animation.preset}
                      onValueChange={(v) => setNested('animation', 'preset', v)}
                      options={[
                        { value: 'none', label: 'None' },
                        { value: 'fade', label: 'Fade' },
                        { value: 'slideUp', label: 'Slide Up' },
                        { value: 'zoom', label: 'Zoom' },
                      ]}
                    />
                  </FormField>
                  <FormField label={`Duration (${form.animation.durationMs}ms)`}>
                    <input type="range" min={100} max={1500} step={50} value={form.animation.durationMs} onChange={(e) => setNested('animation', 'durationMs', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                  </FormField>
                  <FormField label={`Stagger (${form.animation.staggerMs}ms)`}>
                    <input type="range" min={0} max={300} step={20} value={form.animation.staggerMs} onChange={(e) => setNested('animation', 'staggerMs', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                  </FormField>
                </div>
              </div>

              <div className="pt-4 border-t border-border/60 space-y-3">
                <p className="text-xs font-semibold text-foreground">Section Element Visibility</p>
                <div className="flex flex-wrap gap-5">
                  {[
                    { key: 'showEyebrow', label: 'Show Eyebrow Badge' },
                    { key: 'showSecondaryCta', label: 'Show Secondary CTA' },
                    { key: 'showFeatures', label: 'Show Feature Highlights' },
                  ].map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.visibility?.[key] !== false}
                        onChange={(e) => setNested('visibility', key, e.target.checked)}
                        className="h-4 w-4 accent-primary cursor-pointer"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* RIGHT: Sticky Live Preview (Desktop / Tablet / Mobile) */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <Card className="p-4 sm:p-5 border-border bg-card shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
                <Eye size={14} className="text-muted-foreground" /> Live Preview
              </span>

              <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5 text-xs">
                {[
                  { id: 'desktop', label: 'Desktop', icon: Monitor },
                  { id: 'tablet', label: 'Tablet', icon: Tablet },
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPreviewMode(id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded font-medium transition-colors cursor-pointer ${
                      previewMode === id
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon size={12} /> {label}
                  </button>
                ))}
              </div>
            </div>

            <ScaledHeroPreview form={form} previewMode={previewMode} />

            <p className="text-[11px] text-muted-foreground text-center">
              Simulated at {previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '1280px'} using the shared HeroRenderer.
            </p>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialogs (Publish / Reset Draft / Reset All to System Defaults) */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setConfirmModal(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                {confirmModal === 'publish' ? <Rocket size={18} /> : <AlertTriangle size={18} className="text-destructive" />}
              </span>
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  {confirmModal === 'publish'
                    ? 'Publish Hero Changes?'
                    : confirmModal === 'resetDraft'
                    ? 'Reset Draft to Published?'
                    : 'Reset All to System Defaults?'}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  {confirmModal === 'publish'
                    ? 'Your current draft (including any unsaved edits) will immediately become visible on the public Homepage.'
                    : confirmModal === 'resetDraft'
                    ? 'This discards your unpublished draft and restores the last published Hero configuration. The live Homepage will not change.'
                    : 'This replaces your draft with the factory default Hero settings. Your live Homepage will remain unchanged until you explicitly Publish.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={
                  confirmModal === 'publish'
                    ? handleConfirmPublish
                    : confirmModal === 'resetDraft'
                    ? handleConfirmResetDraft
                    : handleConfirmResetDefaults
                }
                className={`px-4 py-2 rounded-md text-xs font-medium cursor-pointer ${
                  confirmModal === 'publish'
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                }`}
              >
                {confirmModal === 'publish'
                  ? 'Confirm & Publish'
                  : confirmModal === 'resetDraft'
                  ? 'Restore Published'
                  : 'Reset Draft to Defaults'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
