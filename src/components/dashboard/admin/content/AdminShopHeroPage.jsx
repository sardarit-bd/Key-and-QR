'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Eye,
  Save,
  Loader2,
  Upload,
  Trash2,
  RotateCcw,
  FileText,
  Film,
  Type,
  Palette,
  LayoutGrid,
  Monitor,
  Tablet,
  Smartphone,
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
  useShopHeroDraft,
  useSaveShopHeroDraft,
  usePublishShopHeroDraft,
  useResetShopHeroDraft,
  useResetShopHeroToDefaults,
  useUploadHeroImage,
} from '@/hooks/dashboard/useAdminHero';
import useProfileUnsavedGuard from '@/components/dashboard/shared/profile/useProfileUnsavedGuard';
import heroService from '@/services/hero-service/hero.service';
import ShopBannerRenderer from '@/components/public/shop/ShopBannerRenderer';
import {
  DEFAULT_SHOP_BANNER_CONFIG,
  resolveShopBannerConfig,
} from '@/components/public/shop/shopBanner.utils';
import {
  ALLOWED_OBJECT_POSITIONS,
  resolveSafeHex,
} from '@/components/public/home/heroStyle.utils';
import {
  validateHeroVideoFile,
  buildCloudinaryVideoUploadPayload,
  clampOpacity,
} from '@/components/public/home/heroMedia.utils';

const TEXTAREA_CLASS =
  'w-full px-3 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 transition-colors min-h-[72px]';
const LABEL_CLASS = 'block text-xs font-medium text-muted-foreground mb-1.5';

const TABS = [
  { id: 'content', label: 'Content', icon: FileText },
  { id: 'media', label: 'Media', icon: Film },
  { id: 'typography', label: 'Typography', icon: Type },
  { id: 'colors', label: 'Colors & Overlay', icon: Palette },
  { id: 'layout', label: 'Layout', icon: LayoutGrid },
];

function FormField({ label, children, hint }) {
  return (
    <div className="space-y-1">
      <label className={LABEL_CLASS}>{label}</label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function CmsSelect({ value, onValueChange, options }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-full h-10 bg-background border-border text-sm text-foreground">
        <SelectValue />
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
  return (
    <div className="space-y-1.5">
      <label className={LABEL_CLASS}>{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safeHex.slice(0, 7)}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-9 rounded-md border border-border bg-transparent p-0.5 cursor-pointer shrink-0"
        />
        <Input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          maxLength={9}
          placeholder={fallback}
          className="h-9 font-mono text-xs uppercase"
        />
      </div>
    </div>
  );
}

function buildFormFromSnapshot(raw) {
  return resolveShopBannerConfig(raw || DEFAULT_SHOP_BANNER_CONFIG);
}

function buildShopBannerPayload(form) {
  return {
    enabled: Boolean(form.enabled),
    imageUrl: (form.desktopMedia?.url || form.imageUrl || '').trim(),
    publicId: (form.desktopMedia?.publicId || form.publicId || '').trim(),
    mediaType: form.mediaType === 'video' ? 'video' : 'image',
    desktopMedia: { ...form.desktopMedia },
    mobileMedia: { ...form.mobileMedia },
    videoUrl: (form.videoUrl || '').trim(),
    posterUrl: (form.posterUrl || '').trim(),
    videoPlayback: { ...form.videoPlayback },
    headline: (form.headline || '').trim(),
    description: (form.description || '').trim(),
    cta: {
      enabled: Boolean(form.cta?.enabled),
      label: (form.cta?.label || '').trim(),
      href: (form.cta?.href || '/shop').trim(),
    },
    overlay: {
      enabled: Boolean(form.overlay?.enabled),
      opacity: clampOpacity(form.overlay?.opacity, 0.4),
      color: form.overlay?.color || '#000000',
    },
    contentAlign: form.contentAlign || 'left',
    verticalAlign: form.verticalAlign || 'center',
    typography: { ...form.typography },
    colors: { ...form.colors },
    layout: { ...form.layout },
  };
}

function ScaledShopBannerPreview({ form, previewMode }) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(520);
  const [contentHeight, setContentHeight] = useState(240);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      if (el.clientWidth > 0) setAvailableWidth(el.clientWidth);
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
      if (el.offsetHeight > 0) setContentHeight(el.offsetHeight);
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
      ? Math.min(availableWidth, 480)
      : availableWidth;
  const boxW = Math.max(220, Math.floor(maxBoxW));
  const scale = boxW / virtualW;
  const boxH = Math.ceil(contentHeight * scale);

  return (
    <div ref={containerRef} className="w-full flex justify-center overflow-hidden">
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
          <ShopBannerRenderer config={form} viewport={previewMode} isPreview />
        </div>
      </div>
    </div>
  );
}

export default function AdminShopHeroPage() {
  const { data: draftEnvelope, isLoading, isError, error, refetch } = useShopHeroDraft();
  const saveDraftMutation = useSaveShopHeroDraft();
  const publishMutation = usePublishShopHeroDraft();
  const resetDraftMutation = useResetShopHeroDraft();
  const resetDefaultsMutation = useResetShopHeroToDefaults();
  const uploadImage = useUploadHeroImage();

  const [activeTab, setActiveTab] = useState('content');
  const [form, setForm] = useState(null);
  const [loadedSerialized, setLoadedSerialized] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop');
  const [confirmModal, setConfirmModal] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [serverSizeEnforcement, setServerSizeEnforcement] = useState(null);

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

  const isBusy =
    isSaving ||
    saveDraftMutation.isPending ||
    publishMutation.isPending ||
    resetDraftMutation.isPending ||
    resetDefaultsMutation.isPending ||
    Boolean(uploadingSlot);

  const setField = useCallback((field, val) => {
    setForm((prev) => (prev ? { ...prev, [field]: val } : prev));
  }, []);

  const setNested = useCallback((section, key, val) => {
    setForm((prev) => (prev ? { ...prev, [section]: { ...prev[section], [key]: val } } : prev));
  }, []);

  const handleSlotUpload = async (slotKey, kind, e, targetField = 'url') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (kind === 'video') {
      const validation = validateHeroVideoFile(file);
      if (!validation.valid) {
        toast.error(validation.error);
        return;
      }
      setUploadingSlot(`${slotKey}_video`);
      setVideoProgress(0);
      try {
        const sigRes = await heroService.getVideoUploadSignature('hero/shop-banner');
        const sig = sigRes?.data || sigRes;
        if (!sig?.signature || !sig?.cloudName) throw new Error('Signed upload unavailable.');
        setServerSizeEnforcement(Boolean(sig.serverSizeEnforcement));

        const { endpoint, fields } = buildCloudinaryVideoUploadPayload(sig);
        const fd = new FormData();
        fd.append('file', file);
        Object.entries(fields).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') fd.append(k, String(v));
        });

        const uploaded = await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', endpoint);
          xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable) setVideoProgress(Math.round((evt.loaded / evt.total) * 100));
          };
          xhr.onload = () => {
            try {
              const json = JSON.parse(xhr.responseText);
              if (xhr.status >= 200 && xhr.status < 300 && json.secure_url) resolve(json);
              else reject(new Error(json?.error?.message || 'Video upload failed.'));
            } catch {
              reject(new Error('Invalid Cloudinary response.'));
            }
          };
          xhr.onerror = () => reject(new Error('Network error during video upload.'));
          xhr.send(fd);
        });

        setForm((prev) => ({
          ...prev,
          [slotKey]: {
            ...prev[slotKey],
            url: uploaded.secure_url,
            publicId: uploaded.public_id || '',
          },
          ...(slotKey === 'desktopMedia' ? { videoUrl: uploaded.secure_url } : {}),
        }));
        toast.success('Shop banner video uploaded.');
      } catch (err) {
        toast.error(err?.response?.data?.message || err?.message || 'Video upload failed.');
      } finally {
        setUploadingSlot(null);
        setVideoProgress(0);
      }
      return;
    }

    setUploadingSlot(`${slotKey}_${targetField}`);
    try {
      const res = await uploadImage.mutateAsync(file);
      const url = res?.url || res?.data?.url;
      const publicId = res?.publicId || res?.data?.publicId || '';
      if (!url) throw new Error('Image upload did not return a URL.');

      setForm((prev) => ({
        ...prev,
        [slotKey]: {
          ...prev[slotKey],
          [targetField]: url,
          ...(targetField === 'url' ? { publicId } : {}),
        },
        ...(slotKey === 'desktopMedia' && targetField === 'url'
          ? { imageUrl: url, publicId }
          : {}),
        ...(slotKey === 'desktopMedia' && targetField === 'posterUrl'
          ? { posterUrl: url }
          : {}),
      }));
      toast.success(targetField === 'posterUrl' ? 'Poster uploaded.' : 'Image uploaded.');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Image upload failed.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSaveDraft = async () => {
    if (!form || isBusy) return;
    setIsSaving(true);
    try {
      const payload = buildShopBannerPayload(form);
      const saved = await saveDraftMutation.mutateAsync({
        payload,
        expectedVersion: draftEnvelope?.version ?? null,
      });
      const synced = buildFormFromSnapshot(saved?.draft || payload);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      toast.success('Shop Banner draft saved.');
    } catch (err) {
      if (err?.response?.status === 409) {
        toast.error('Draft modified in another session. Reloading…');
        const refreshed = await refetch();
        if (refreshed?.data?.draft) {
          const latest = buildFormFromSnapshot(refreshed.data.draft);
          setForm(latest);
          setLoadedSerialized(JSON.stringify(latest));
        }
      } else {
        toast.error(err?.response?.data?.message || err?.message || 'Failed to save draft.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmPublish = async () => {
    if (!form || isBusy) return;
    setIsSaving(true);
    try {
      if (hasUnsavedChanges) {
        await saveDraftMutation.mutateAsync({
          payload: buildShopBannerPayload(form),
          expectedVersion: draftEnvelope?.version ?? null,
        });
      }
      const published = await publishMutation.mutateAsync();
      const synced = buildFormFromSnapshot(published?.published || form);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      setConfirmModal(null);
      toast.success('Shop Banner published live!');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to publish.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmResetDraft = async () => {
    if (isBusy) return;
    setIsSaving(true);
    try {
      const res = await resetDraftMutation.mutateAsync();
      const synced = buildFormFromSnapshot(res?.draft);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      setConfirmModal(null);
      toast.success('Draft discarded. Restored published Shop Banner.');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to reset draft.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmResetDefaults = async () => {
    if (isBusy) return;
    setIsSaving(true);
    try {
      const res = await resetDefaultsMutation.mutateAsync();
      const synced = buildFormFromSnapshot(res?.draft);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      setConfirmModal(null);
      toast.success('Factory defaults loaded into draft (not yet published).');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to reset defaults.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !form) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6">
        <Card className="p-6 border-destructive/40 bg-card text-center space-y-3">
          <p className="text-sm font-medium text-destructive">
            {error?.message || 'Failed to load Shop Banner CMS.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium cursor-pointer"
          >
            Retry
          </button>
        </Card>
      </div>
    );
  }

  const statusBadge = hasUnsavedChanges
    ? { label: 'Unsaved Changes', cls: 'bg-muted text-foreground border-border' }
    : draftEnvelope?.hasUnpublishedChanges
    ? { label: 'Draft Saved', cls: 'bg-primary/10 text-primary border-primary/30' }
    : { label: 'Published', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Shop Banner CMS
            </h1>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Customize the promotional banner displayed on <code className="text-[11px]">/shop</code> with isolated Draft &amp; Publish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy || (!draftEnvelope?.hasUnpublishedChanges && !hasUnsavedChanges)}
            onClick={() => setConfirmModal('resetDraft')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground disabled:opacity-40 cursor-pointer"
          >
            <Undo2 size={14} /> Reset Draft
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setConfirmModal('resetDefaults')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground disabled:opacity-40 cursor-pointer"
          >
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save Draft
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setConfirmModal('publish')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            <Rocket size={14} /> Publish
          </button>
        </div>
      </div>

      {/* Main Two-Column CMS Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-6 min-w-0 space-y-5">
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-muted/40 p-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === id
                    ? 'bg-card text-foreground shadow-sm border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          {/* TAB 1: CONTENT */}
          {activeTab === 'content' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <h2 className="text-sm font-semibold text-foreground">Banner Content</h2>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.enabled)}
                    onChange={(e) => setField('enabled', e.target.checked)}
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                  Banner Enabled
                </label>
              </div>

              <FormField label="Headline (Optional)" hint="Leave empty for image-only campaign banner.">
                <Input value={form.headline} onChange={(e) => setField('headline', e.target.value)} maxLength={200} />
              </FormField>

              <FormField label="Description (Optional)">
                <textarea value={form.description} onChange={(e) => setField('description', e.target.value)} maxLength={1000} className={TEXTAREA_CLASS} />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border/60">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer self-center">
                  <input
                    type="checkbox"
                    checked={Boolean(form.cta.enabled)}
                    onChange={(e) => setNested('cta', 'enabled', e.target.checked)}
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                  Show CTA Button
                </label>
                <FormField label="CTA Label">
                  <Input value={form.cta.label} onChange={(e) => setNested('cta', 'label', e.target.value)} maxLength={100} />
                </FormField>
                <FormField label="CTA Link">
                  <Input value={form.cta.href} onChange={(e) => setNested('cta', 'href', e.target.value)} maxLength={300} />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                <FormField label="Horizontal Alignment">
                  <CmsSelect
                    value={form.contentAlign}
                    onValueChange={(v) => setField('contentAlign', v)}
                    options={[
                      { value: 'left', label: 'Left' },
                      { value: 'center', label: 'Center' },
                      { value: 'right', label: 'Right' },
                    ]}
                  />
                </FormField>
                <FormField label="Vertical Alignment">
                  <CmsSelect
                    value={form.verticalAlign}
                    onValueChange={(v) => setField('verticalAlign', v)}
                    options={[
                      { value: 'top', label: 'Top' },
                      { value: 'center', label: 'Center' },
                      { value: 'bottom', label: 'Bottom' },
                    ]}
                  />
                </FormField>
              </div>
            </Card>
          )}

          {/* TAB 2: MEDIA */}
          {activeTab === 'media' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Banner Media</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Videos upload directly to Cloudinary (<code className="text-[11px]">hero/shop-banner</code>) up to 50 MB
                    {serverSizeEnforcement === false ? ' (client-side check).' : '.'}
                  </p>
                </div>
                <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5 text-xs">
                  {['image', 'video'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setField('mediaType', m)}
                      className={`px-3 py-1 rounded font-medium capitalize cursor-pointer ${
                        form.mediaType === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'desktopMedia', label: 'Desktop Media' },
                  { key: 'mobileMedia', label: 'Mobile Media (Optional)' },
                ].map(({ key, label }) => {
                  const slot = form[key] || {};
                  const isSlotUploading = uploadingSlot?.startsWith(`${key}_`);
                  return (
                    <div key={key} className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                      <p className="text-xs font-semibold text-foreground">{label}</p>
                      {slot.url ? (
                        form.mediaType === 'video' ? (
                          <video src={slot.url} poster={slot.posterUrl || undefined} muted playsInline controls className="w-full h-28 rounded-lg object-cover bg-black border border-border" />
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={slot.url} alt={slot.alt || label} className="w-full h-28 rounded-lg object-cover border border-border" />
                        )
                      ) : (
                        <div className="w-full h-28 rounded-lg border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground text-center px-2">
                          {key === 'mobileMedia' ? 'Falls back to Desktop media' : 'No media uploaded'}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 cursor-pointer">
                          {isSlotUploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                          {isSlotUploading
                            ? form.mediaType === 'video'
                              ? `${videoProgress}%`
                              : 'Uploading…'
                            : form.mediaType === 'video'
                            ? 'Upload Video'
                            : 'Upload Image'}
                          <input
                            type="file"
                            accept={form.mediaType === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                            onChange={(e) => handleSlotUpload(key, form.mediaType, e, 'url')}
                            disabled={Boolean(uploadingSlot)}
                            className="hidden"
                          />
                        </label>
                        {form.mediaType === 'video' && (
                          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium cursor-pointer">
                            <Upload size={12} /> Poster
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSlotUpload(key, 'image', e, 'posterUrl')}
                              disabled={Boolean(uploadingSlot)}
                              className="hidden"
                            />
                          </label>
                        )}
                        {slot.url && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                [key]: { ...p[key], url: '', publicId: '' },
                                ...(key === 'desktopMedia' ? { imageUrl: '', publicId: '', videoUrl: '' } : {}),
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-destructive/30 text-destructive text-xs font-medium hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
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
                        <FormField label="Position">
                          <CmsSelect
                            value={slot.objectPosition || 'center'}
                            onValueChange={(v) => setNested(key, 'objectPosition', v)}
                            options={ALLOWED_OBJECT_POSITIONS.map((p) => ({ value: p, label: p }))}
                          />
                        </FormField>
                      </div>
                    </div>
                  );
                })}
              </div>

              {form.mediaType === 'video' && (
                <div className="flex flex-wrap gap-5 pt-2 border-t border-border/60">
                  {[
                    { key: 'autoplay', label: 'Autoplay (muted)' },
                    { key: 'muted', label: 'Muted' },
                    { key: 'loop', label: 'Loop' },
                    { key: 'controls', label: 'Show Controls' },
                  ].map(({ key, label }) => (
                    <label key={key} className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(form.videoPlayback[key])}
                        onChange={(e) => setNested('videoPlayback', key, e.target.checked)}
                        className="h-4 w-4 accent-primary cursor-pointer"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* TAB 3: TYPOGRAPHY */}
          {activeTab === 'typography' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
              <h2 className="text-sm font-semibold text-foreground">Typography</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Font Family">
                  <CmsSelect
                    value={form.typography.fontFamily}
                    onValueChange={(v) => setNested('typography', 'fontFamily', v)}
                    options={[
                      { value: 'inter', label: 'Inter' },
                      { value: 'playfair', label: 'Playfair Display' },
                      { value: 'cormorant', label: 'Cormorant Garamond' },
                    ]}
                  />
                </FormField>
                <FormField label="Headline Weight">
                  <CmsSelect
                    value={form.typography.headlineWeight}
                    onValueChange={(v) => setNested('typography', 'headlineWeight', v)}
                    options={[
                      { value: 'normal', label: 'Normal' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'semibold', label: 'Semibold' },
                      { value: 'bold', label: 'Bold' },
                    ]}
                  />
                </FormField>
                <FormField label="Headline Desktop Size">
                  <CmsSelect
                    value={form.typography.headlineSizeDesktop}
                    onValueChange={(v) => setNested('typography', 'headlineSizeDesktop', v)}
                    options={[
                      { value: 'sm', label: 'Small' },
                      { value: 'md', label: 'Medium' },
                      { value: 'lg', label: 'Large' },
                      { value: 'xl', label: 'Extra Large' },
                    ]}
                  />
                </FormField>
                <FormField label="Headline Mobile Size">
                  <CmsSelect
                    value={form.typography.headlineSizeMobile}
                    onValueChange={(v) => setNested('typography', 'headlineSizeMobile', v)}
                    options={[
                      { value: 'xs', label: 'XS' },
                      { value: 'sm', label: 'Small' },
                      { value: 'md', label: 'Medium' },
                      { value: 'lg', label: 'Large' },
                    ]}
                  />
                </FormField>
                <FormField label="Description Desktop Size">
                  <CmsSelect
                    value={form.typography.descriptionSizeDesktop}
                    onValueChange={(v) => setNested('typography', 'descriptionSizeDesktop', v)}
                    options={[
                      { value: 'xs', label: 'XS' },
                      { value: 'sm', label: 'Small' },
                      { value: 'md', label: 'Medium' },
                      { value: 'lg', label: 'Large' },
                    ]}
                  />
                </FormField>
                <FormField label="Description Mobile Size">
                  <CmsSelect
                    value={form.typography.descriptionSizeMobile}
                    onValueChange={(v) => setNested('typography', 'descriptionSizeMobile', v)}
                    options={[
                      { value: 'xs', label: 'XS' },
                      { value: 'sm', label: 'Small' },
                      { value: 'md', label: 'Medium' },
                    ]}
                  />
                </FormField>
              </div>
            </Card>
          )}

          {/* TAB 4: COLORS & OVERLAY */}
          {activeTab === 'colors' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
              <h2 className="text-sm font-semibold text-foreground">Colors &amp; Overlay</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ColorInput label="Background Fallback" value={form.colors.sectionBg} fallback="#2E2A24" onChange={(v) => setNested('colors', 'sectionBg', v)} />
                <ColorInput label="Headline Color" value={form.colors.headline} fallback="#FFFFFF" onChange={(v) => setNested('colors', 'headline', v)} />
                <ColorInput label="Description Color" value={form.colors.description} fallback="#F3F4F6" onChange={(v) => setNested('colors', 'description', v)} />
                <ColorInput label="CTA Background" value={form.colors.ctaBg} fallback="#FFFFFF" onChange={(v) => setNested('colors', 'ctaBg', v)} />
                <ColorInput label="CTA Text" value={form.colors.ctaText} fallback="#111827" onChange={(v) => setNested('colors', 'ctaText', v)} />
                <ColorInput label="CTA Border" value={form.colors.ctaBorder} fallback="#FFFFFF" onChange={(v) => setNested('colors', 'ctaBorder', v)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-border/60">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer self-center">
                  <input
                    type="checkbox"
                    checked={Boolean(form.overlay.enabled)}
                    onChange={(e) => setNested('overlay', 'enabled', e.target.checked)}
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                  Enable Overlay
                </label>
                <FormField label={`Opacity (${Math.round((form.overlay.opacity ?? 0.4) * 100)}%)`}>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={form.overlay.opacity ?? 0.4}
                    onChange={(e) => setNested('overlay', 'opacity', clampOpacity(e.target.value, 0.4))}
                    className="w-full accent-primary cursor-pointer"
                  />
                </FormField>
                <ColorInput label="Overlay Color" value={form.overlay.color} fallback="#000000" onChange={(v) => setNested('overlay', 'color', v)} />
              </div>
            </Card>
          )}

          {/* TAB 5: LAYOUT */}
          {activeTab === 'layout' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
              <h2 className="text-sm font-semibold text-foreground">Layout &amp; Responsive Heights</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label={`Desktop Height (${form.layout.heightDesktop}px)`}>
                  <input type="range" min={140} max={600} step={8} value={form.layout.heightDesktop} onChange={(e) => setNested('layout', 'heightDesktop', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Tablet Height (${form.layout.heightTablet}px)`}>
                  <input type="range" min={140} max={520} step={8} value={form.layout.heightTablet} onChange={(e) => setNested('layout', 'heightTablet', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Mobile Height (${form.layout.heightMobile}px)`}>
                  <input type="range" min={120} max={480} step={8} value={form.layout.heightMobile} onChange={(e) => setNested('layout', 'heightMobile', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Content Max Width (${form.layout.contentMaxWidth}px)`}>
                  <input type="range" min={280} max={1200} step={20} value={form.layout.contentMaxWidth} onChange={(e) => setNested('layout', 'contentMaxWidth', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Desktop Padding Y (${form.layout.paddingYDesktop}px)`}>
                  <input type="range" min={0} max={160} step={4} value={form.layout.paddingYDesktop} onChange={(e) => setNested('layout', 'paddingYDesktop', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Mobile Padding Y (${form.layout.paddingYMobile}px)`}>
                  <input type="range" min={0} max={120} step={4} value={form.layout.paddingYMobile} onChange={(e) => setNested('layout', 'paddingYMobile', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
              </div>
            </Card>
          )}
        </div>

        {/* RIGHT: Sticky Live Preview */}
        <div className="xl:col-span-6 xl:sticky xl:top-6 min-w-0 space-y-4">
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
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded font-medium cursor-pointer ${
                      previewMode === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon size={12} /> {label}
                  </button>
                ))}
              </div>
            </div>

            <ScaledShopBannerPreview form={form} previewMode={previewMode} />

            <p className="text-[11px] text-muted-foreground text-center">
              Simulated at {previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '1280px'} using the shared ShopBannerRenderer.
            </p>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialogs */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setConfirmModal(null)}>
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                {confirmModal === 'publish' ? <Rocket size={18} /> : <AlertTriangle size={18} className="text-destructive" />}
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {confirmModal === 'publish'
                    ? 'Publish Shop Banner Changes?'
                    : confirmModal === 'resetDraft'
                    ? 'Discard Unpublished Draft?'
                    : 'Reset Shop Banner to Defaults?'}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {confirmModal === 'publish'
                    ? 'Your current Shop Banner configuration will become live on /shop immediately.'
                    : confirmModal === 'resetDraft'
                    ? 'Unpublished draft edits will be discarded and restored to the last published version.'
                    : 'Factory defaults will be loaded into your draft (not yet published).'}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setConfirmModal(null)} className="px-3.5 py-2 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={
                  confirmModal === 'publish'
                    ? handleConfirmPublish
                    : confirmModal === 'resetDraft'
                    ? handleConfirmResetDraft
                    : handleConfirmResetDefaults
                }
                className={`px-4 py-2 rounded-md text-xs font-medium cursor-pointer disabled:opacity-40 ${
                  confirmModal === 'publish'
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                }`}
              >
                {confirmModal === 'publish' ? 'Confirm Publish' : confirmModal === 'resetDraft' ? 'Discard Draft' : 'Load Defaults'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
