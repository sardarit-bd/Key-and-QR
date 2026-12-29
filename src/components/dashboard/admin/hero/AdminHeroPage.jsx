'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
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

function ColorInput({ label, value, fallback, onChange }) {
  const safeHex = resolveSafeHex(value, fallback);
  const pickerHex = safeHex.slice(0, 7);
  return (
    <div className="space-y-1">
      <label className={LABEL_CLASS}>{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={pickerHex}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} picker`}
          className="h-10 w-10 rounded-md border border-border bg-background p-1 cursor-pointer shrink-0"
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          maxLength={9}
          placeholder={fallback}
          className={`${INPUT_CLASS} font-mono text-xs`}
        />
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

  const handleSaveDraft = async () => {
    if (!form || isSaving || uploadingSlot) return;
    setIsSaving(true);
    try {
      const payload = {
        eyebrow: form.eyebrow,
        title: form.title,
        description: form.description,
        primaryCta: form.primaryCta,
        secondaryCta: form.secondaryCta,
        heroImage: form.heroImage,
        mediaType: form.mediaType,
        desktopMedia: form.desktopMedia,
        mobileMedia: form.mobileMedia,
        overlay: {
          enabled: Boolean(form.overlay?.enabled),
          opacity: clampOpacity(form.overlay?.opacity, 0.85),
          color: form.overlay?.color || '#FAF9F7',
        },
        layout: form.layout,
        visibility: form.visibility,
        typography: form.typography,
        colors: form.colors,
        buttons: form.buttons,
        spacing: form.spacing,
        animation: form.animation,
        features: form.features.map((f, i) => ({
          icon: f.icon || 'Sparkles',
          title: f.title || '',
          description: f.description || '',
          enabled: f.enabled !== false,
          order: i + 1,
        })),
        enabled: form.enabled !== false,
      };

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
          payload: form,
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
                          <select
                            value={slot.objectFit || 'cover'}
                            onChange={(e) => setNested(key, 'objectFit', e.target.value)}
                            className={INPUT_CLASS}
                          >
                            <option value="cover">Cover</option>
                            <option value="contain">Contain</option>
                          </select>
                        </FormField>
                        <FormField label="Focal Point">
                          <select
                            value={slot.objectPosition || '80% center'}
                            onChange={(e) => setNested(key, 'objectPosition', e.target.value)}
                            className={INPUT_CLASS}
                          >
                            {ALLOWED_OBJECT_POSITIONS.map((pos) => (
                              <option key={pos} value={pos}>
                                {pos}
                              </option>
                            ))}
                          </select>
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
                <select
                  value={form.typography.fontFamily}
                  onChange={(e) => setNested('typography', 'fontFamily', e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="inter">Inter (Modern Sans)</option>
                  <option value="playfair">Playfair Display (Editorial Serif)</option>
                  <option value="cormorant">Cormorant Garamond (Luxury Serif)</option>
                </select>
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField label="Headline Desktop Size">
                  <select
                    value={form.typography.headline.sizeDesktop}
                    onChange={(e) =>
                      setNested('typography', 'headline', { ...form.typography.headline, sizeDesktop: e.target.value })
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="md">Medium</option>
                    <option value="lg">Large</option>
                    <option value="xl">Extra Large</option>
                    <option value="2xl">2XL</option>
                  </select>
                </FormField>
                <FormField label="Headline Mobile Size">
                  <select
                    value={form.typography.headline.sizeMobile}
                    onChange={(e) =>
                      setNested('typography', 'headline', { ...form.typography.headline, sizeMobile: e.target.value })
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="sm">Small</option>
                    <option value="md">Medium</option>
                    <option value="lg">Large</option>
                    <option value="xl">Extra Large</option>
                  </select>
                </FormField>
                <FormField label="Headline Weight">
                  <select
                    value={form.typography.headline.weight}
                    onChange={(e) =>
                      setNested('typography', 'headline', { ...form.typography.headline, weight: e.target.value })
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="normal">Normal</option>
                    <option value="medium">Medium</option>
                    <option value="semibold">Semibold</option>
                    <option value="bold">Bold</option>
                  </select>
                </FormField>
              </div>

              <CollapsibleAdvanced title="Advanced Typography (Line Height, Tracking, Transform)">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="Headline Line Height">
                    <select
                      value={form.typography.headline.lineHeight}
                      onChange={(e) =>
                        setNested('typography', 'headline', { ...form.typography.headline, lineHeight: e.target.value })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="tight">Tight</option>
                      <option value="snug">Snug</option>
                      <option value="normal">Normal</option>
                      <option value="relaxed">Relaxed</option>
                    </select>
                  </FormField>
                  <FormField label="Headline Tracking">
                    <select
                      value={form.typography.headline.letterSpacing}
                      onChange={(e) =>
                        setNested('typography', 'headline', { ...form.typography.headline, letterSpacing: e.target.value })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="tight">Tight</option>
                      <option value="normal">Normal</option>
                      <option value="wide">Wide</option>
                    </select>
                  </FormField>
                  <FormField label="Headline Transform">
                    <select
                      value={form.typography.headline.transform}
                      onChange={(e) =>
                        setNested('typography', 'headline', { ...form.typography.headline, transform: e.target.value })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="none">None</option>
                      <option value="uppercase">Uppercase</option>
                      <option value="capitalize">Capitalize</option>
                    </select>
                  </FormField>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="Description Desktop">
                    <select
                      value={form.typography.description.sizeDesktop}
                      onChange={(e) =>
                        setNested('typography', 'description', { ...form.typography.description, sizeDesktop: e.target.value })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                    </select>
                  </FormField>
                  <FormField label="Description Mobile">
                    <select
                      value={form.typography.description.sizeMobile}
                      onChange={(e) =>
                        setNested('typography', 'description', { ...form.typography.description, sizeMobile: e.target.value })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="xs">XS</option>
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                    </select>
                  </FormField>
                  <FormField label="Eyebrow Size">
                    <select
                      value={form.typography.eyebrow.size}
                      onChange={(e) =>
                        setNested('typography', 'eyebrow', { ...form.typography.eyebrow, size: e.target.value })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="xs">XS</option>
                      <option value="sm">Small</option>
                    </select>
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
                    <select value={form.buttons.size} onChange={(e) => setNested('buttons', 'size', e.target.value)} className={INPUT_CLASS}>
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                    </select>
                  </FormField>
                  <FormField label="Border Radius">
                    <select value={form.buttons.radius} onChange={(e) => setNested('buttons', 'radius', e.target.value)} className={INPUT_CLASS}>
                      <option value="none">Square</option>
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                      <option value="full">Pill</option>
                    </select>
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

                <CollapsibleAdvanced title="Primary & Secondary Button Colors">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <ColorInput label="Primary Background" value={form.buttons.primary.bg} fallback="#111827" onChange={(v) => setNested('buttons', 'primary', { ...form.buttons.primary, bg: v })} />
                    <ColorInput label="Primary Text" value={form.buttons.primary.text} fallback="#FFFFFF" onChange={(v) => setNested('buttons', 'primary', { ...form.buttons.primary, text: v })} />
                    <ColorInput label="Secondary Text" value={form.buttons.secondary.text} fallback="#1F2937" onChange={(v) => setNested('buttons', 'secondary', { ...form.buttons.secondary, text: v })} />
                    <ColorInput label="Secondary Border" value={form.buttons.secondary.border} fallback="#D1D5DB" onChange={(v) => setNested('buttons', 'secondary', { ...form.buttons.secondary, border: v })} />
                  </div>
                </CollapsibleAdvanced>
              </Card>
            </>
          )}

          {/* TAB 5: LAYOUT & RESPONSIVE */}
          {activeTab === 'layout' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
              <h2 className="text-sm font-semibold text-foreground">Layout &amp; Spacing</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Horizontal Alignment">
                  <select value={form.layout.textAlign} onChange={(e) => setNested('layout', 'textAlign', e.target.value)} className={INPUT_CLASS}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </FormField>
                <FormField label="Vertical Alignment">
                  <select value={form.layout.verticalAlign} onChange={(e) => setNested('layout', 'verticalAlign', e.target.value)} className={INPUT_CLASS}>
                    <option value="top">Top</option>
                    <option value="center">Center</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                <FormField label={`Desktop Min Height (${form.spacing.minHeightDesktop}vh)`}>
                  <input type="range" min={40} max={100} value={form.spacing.minHeightDesktop} onChange={(e) => setNested('spacing', 'minHeightDesktop', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Mobile Min Height (${form.spacing.minHeightMobile}vh)`}>
                  <input type="range" min={40} max={100} value={form.spacing.minHeightMobile} onChange={(e) => setNested('spacing', 'minHeightMobile', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Content Max Width (${form.spacing.contentMaxWidth}px)`}>
                  <input type="range" min={320} max={1200} step={10} value={form.spacing.contentMaxWidth} onChange={(e) => setNested('spacing', 'contentMaxWidth', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Content Gap (${form.spacing.contentGap}px)`}>
                  <input type="range" min={8} max={64} step={2} value={form.spacing.contentGap} onChange={(e) => setNested('spacing', 'contentGap', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
              </div>

              <CollapsibleAdvanced title="Vertical Padding (Desktop & Mobile)">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label={`Desktop Padding Y (${form.spacing.paddingYDesktop}px)`}>
                    <input type="range" min={16} max={200} step={4} value={form.spacing.paddingYDesktop} onChange={(e) => setNested('spacing', 'paddingYDesktop', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                  </FormField>
                  <FormField label={`Mobile Padding Y (${form.spacing.paddingYMobile}px)`}>
                    <input type="range" min={16} max={160} step={4} value={form.spacing.paddingYMobile} onChange={(e) => setNested('spacing', 'paddingYMobile', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                  </FormField>
                </div>
              </CollapsibleAdvanced>
            </Card>
          )}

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
                    <select value={form.animation.preset} onChange={(e) => setNested('animation', 'preset', e.target.value)} className={INPUT_CLASS}>
                      <option value="none">None</option>
                      <option value="fade">Fade</option>
                      <option value="slideUp">Slide Up</option>
                      <option value="zoom">Zoom</option>
                    </select>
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

            <div
              className={`relative mx-auto overflow-hidden rounded-xl border border-border shadow-inner transition-all ${
                previewMode === 'mobile'
                  ? 'w-[260px] aspect-[9/16]'
                  : previewMode === 'tablet'
                  ? 'w-[340px] max-w-full aspect-[4/5]'
                  : 'w-full aspect-[16/10]'
              }`}
            >
              <HeroRenderer
                config={form}
                isMobile={previewMode === 'mobile'}
                isPreview
              />
            </div>

            <p className="text-[11px] text-muted-foreground text-center">
              Live preview uses the shared HeroRenderer and reflects all unsaved changes immediately.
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
