'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Eye,
  Save,
  Loader2,
  Plus,
  Trash2,
  Upload,
  RotateCcw,
  FileText,
  Palette,
  LayoutGrid,
  Monitor,
  Tablet,
  Smartphone,
  ArrowUp,
  ArrowDown,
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
  useHowItWorksPageDraft,
  useSaveHowItWorksPageDraft,
  usePublishHowItWorksPageDraft,
  useResetHowItWorksPageDraft,
  useResetHowItWorksPageToDefaults,
  useUploadHeroImage,
} from '@/hooks/dashboard/useAdminHero';
import useProfileUnsavedGuard from '@/components/dashboard/shared/profile/useProfileUnsavedGuard';
import CategoryIconPicker from '@/components/dashboard/admin/categories/CategoryIconPicker';
import HowItWorksPageRenderer from '@/components/public/how-it-works/HowItWorksPageRenderer';
import {
  DEFAULT_HOW_IT_WORKS_PAGE_CONFIG,
  resolveHowItWorksPageConfig,
} from '@/components/public/how-it-works/howItWorksPage.utils';

const TEXTAREA_CLASS =
  'w-full px-3 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 transition-colors min-h-[72px]';
const LABEL_CLASS = 'block text-xs font-medium text-muted-foreground mb-1.5';

const TABS = [
  { id: 'content', label: 'Content & Steps', icon: FileText },
  { id: 'layout', label: 'Layout & Spacing', icon: LayoutGrid },
  { id: 'style', label: 'Typography & Colors', icon: Palette },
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
  const safe = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test((value || '').trim()) ? value.trim() : fallback;
  return (
    <div className="space-y-1.5">
      <label className={LABEL_CLASS}>{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safe.slice(0, 7)}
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
  const resolved = resolveHowItWorksPageConfig(raw || DEFAULT_HOW_IT_WORKS_PAGE_CONFIG);
  return {
    enabled: resolved.enabled,
    eyebrow: resolved.eyebrow,
    heading: resolved.heading,
    subheading: resolved.subheading,
    cta: { ...resolved.cta },
    steps: (Array.isArray(raw?.steps) && raw.steps.length > 0 ? raw.steps : resolved.steps).map((s, idx) => ({
      title: s.title || '',
      description: s.description || '',
      icon: s.icon || 'Sparkles',
      imageUrl: s.imageUrl || '',
      bgColor: s.bgColor || '#F2EBDD',
      iconColor: s.iconColor || '#182235',
      order: s.order !== undefined ? Number(s.order) : idx + 1,
      enabled: s.enabled !== false,
    })),
    layout: { ...resolved.layout },
    typography: { ...resolved.typography },
    colors: { ...resolved.colors },
  };
}

function buildPayload(form) {
  return {
    enabled: Boolean(form.enabled),
    eyebrow: (form.eyebrow || '').trim(),
    heading: (form.heading || '').trim(),
    subheading: (form.subheading || '').trim(),
    cta: {
      enabled: Boolean(form.cta?.enabled),
      label: (form.cta?.label || '').trim(),
      href: (form.cta?.href || '/shop').trim(),
    },
    steps: (form.steps || []).map((s, idx) => ({
      title: (s.title || '').trim(),
      description: (s.description || '').trim(),
      icon: s.icon || 'Sparkles',
      imageUrl: (s.imageUrl || '').trim(),
      bgColor: s.bgColor || '#F2EBDD',
      iconColor: s.iconColor || '#182235',
      order: idx + 1,
      enabled: s.enabled !== false,
    })),
    layout: { ...form.layout },
    typography: { ...form.typography },
    colors: { ...form.colors },
  };
}

function ScaledDedicatedPreview({ form, previewMode }) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(520);
  const [contentHeight, setContentHeight] = useState(640);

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
          <HowItWorksPageRenderer config={form} viewport={previewMode} isPreview />
        </div>
      </div>
    </div>
  );
}

export default function AdminHowItWorksPageCms() {
  const { data: draftEnvelope, isLoading, isError, error, refetch } = useHowItWorksPageDraft();
  const saveDraftMutation = useSaveHowItWorksPageDraft();
  const publishMutation = usePublishHowItWorksPageDraft();
  const resetDraftMutation = useResetHowItWorksPageDraft();
  const resetDefaultsMutation = useResetHowItWorksPageToDefaults();
  const uploadImage = useUploadHeroImage();

  const [activeTab, setActiveTab] = useState('content');
  const [form, setForm] = useState(null);
  const [loadedSerialized, setLoadedSerialized] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop');
  const [confirmModal, setConfirmModal] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState(null);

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
    uploadingIdx !== null;

  const setField = useCallback((field, val) => {
    setForm((prev) => (prev ? { ...prev, [field]: val } : prev));
  }, []);

  const setNested = useCallback((section, key, val) => {
    setForm((prev) => (prev ? { ...prev, [section]: { ...prev[section], [key]: val } } : prev));
  }, []);

  const updateStep = useCallback((index, patch) => {
    setForm((prev) => {
      if (!prev) return prev;
      const steps = [...prev.steps];
      steps[index] = { ...steps[index], ...patch };
      return { ...prev, steps };
    });
  }, []);

  const addStep = () => {
    if (!form || form.steps.length >= 8) return toast.error('Maximum of 8 steps allowed.');
    setForm((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          title: `Step ${prev.steps.length + 1}`,
          description: '',
          icon: 'Sparkles',
          imageUrl: '',
          bgColor: '#F2EBDD',
          iconColor: '#182235',
          order: prev.steps.length + 1,
          enabled: true,
        },
      ],
    }));
  };

  const removeStep = (index) => {
    if (!form || form.steps.length <= 1) return toast.error('At least 1 step is required.');
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index).map((s, i) => ({ ...s, order: i + 1 })),
    }));
  };

  const moveStep = (index, dir) => {
    if (!form) return;
    const target = index + dir;
    if (target < 0 || target >= form.steps.length) return;
    setForm((prev) => {
      const steps = [...prev.steps];
      [steps[index], steps[target]] = [steps[target], steps[index]];
      return { ...prev, steps: steps.map((s, i) => ({ ...s, order: i + 1 })) };
    });
  };

  const handleStepImageUpload = async (idx, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingIdx(idx);
    try {
      const res = await uploadImage.mutateAsync(file);
      const url = res?.url || res?.data?.url;
      if (!url) throw new Error('Upload failed');
      updateStep(idx, { imageUrl: url });
      toast.success(`Step #${idx + 1} image uploaded.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Image upload failed.');
    } finally {
      setUploadingIdx(null);
    }
  };

  const validateForm = () => {
    if (!form.heading?.trim()) return 'Heading is required.';
    if (!form.steps?.length || form.steps.length > 8) return 'Steps must be between 1 and 8.';
    if (form.steps.filter((s) => s.enabled !== false).length === 0) {
      return 'At least one step must be visible.';
    }
    for (let i = 0; i < form.steps.length; i++) {
      if (!form.steps[i].title?.trim()) return `Step #${i + 1} title is required.`;
    }
    return null;
  };

  const handleSaveDraft = async () => {
    if (!form || isBusy) return;
    const errMsg = validateForm();
    if (errMsg) return toast.error(errMsg);
    setIsSaving(true);
    try {
      const payload = buildPayload(form);
      const saved = await saveDraftMutation.mutateAsync({
        payload,
        expectedVersion: draftEnvelope?.version ?? null,
      });
      const synced = buildFormFromSnapshot(saved?.draft || payload);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      toast.success('Dedicated How It Works page draft saved.');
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
    const errMsg = validateForm();
    if (errMsg) {
      setConfirmModal(null);
      return toast.error(errMsg);
    }
    setIsSaving(true);
    try {
      if (hasUnsavedChanges) {
        await saveDraftMutation.mutateAsync({
          payload: buildPayload(form),
          expectedVersion: draftEnvelope?.version ?? null,
        });
      }
      const published = await publishMutation.mutateAsync();
      const synced = buildFormFromSnapshot(published?.published || form);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      setConfirmModal(null);
      toast.success('Dedicated /how-it-works page published live!');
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
      toast.success('Draft discarded. Restored published configuration.');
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
      toast.success('Original 3-step factory defaults loaded into draft.');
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
            {error?.message || 'Failed to load Dedicated How It Works Page CMS.'}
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
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Dedicated How It Works Page CMS
            </h1>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Manages <code className="text-[11px]">/how-it-works</code> independently from the Homepage section.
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === id
                    ? 'bg-card text-foreground shadow-sm border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          {activeTab === 'content' && (
            <>
              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <h2 className="text-sm font-semibold text-foreground">Page Content &amp; CTA</h2>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.enabled)}
                      onChange={(e) => setField('enabled', e.target.checked)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    Page Enabled
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Eyebrow (Optional)">
                    <Input value={form.eyebrow} onChange={(e) => setField('eyebrow', e.target.value)} maxLength={200} />
                  </FormField>
                  <FormField label="Main Heading" required>
                    <Input value={form.heading} onChange={(e) => setField('heading', e.target.value)} maxLength={200} />
                  </FormField>
                </div>

                <FormField label="Subheading">
                  <Input value={form.subheading} onChange={(e) => setField('subheading', e.target.value)} maxLength={500} />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border/60">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer self-center">
                    <input
                      type="checkbox"
                      checked={Boolean(form.cta.enabled)}
                      onChange={(e) => setNested('cta', 'enabled', e.target.checked)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    Show CTA
                  </label>
                  <FormField label="CTA Label">
                    <Input value={form.cta.label} onChange={(e) => setNested('cta', 'label', e.target.value)} maxLength={120} />
                  </FormField>
                  <FormField label="CTA Link">
                    <Input value={form.cta.href} onChange={(e) => setNested('cta', 'href', e.target.value)} maxLength={300} />
                  </FormField>
                </div>
              </Card>

              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <h2 className="text-sm font-semibold text-foreground">Steps ({form.steps.length}/8)</h2>
                  <button
                    type="button"
                    onClick={addStep}
                    disabled={form.steps.length >= 8}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground disabled:opacity-40 cursor-pointer"
                  >
                    <Plus size={14} /> Add Step
                  </button>
                </div>

                <div className="space-y-3">
                  {form.steps.map((step, idx) => (
                    <div key={idx} className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                        <span className="text-xs font-semibold text-foreground">
                          #{idx + 1} {step.title || 'Untitled Step'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => moveStep(idx, -1)} disabled={idx === 0} className="p-1 rounded border border-border bg-card hover:bg-muted disabled:opacity-30 cursor-pointer">
                            <ArrowUp size={13} />
                          </button>
                          <button type="button" onClick={() => moveStep(idx, 1)} disabled={idx === form.steps.length - 1} className="p-1 rounded border border-border bg-card hover:bg-muted disabled:opacity-30 cursor-pointer">
                            <ArrowDown size={13} />
                          </button>
                          <label className="inline-flex items-center gap-1 text-xs text-muted-foreground ml-2 cursor-pointer">
                            <input type="checkbox" checked={step.enabled !== false} onChange={(e) => updateStep(idx, { enabled: e.target.checked })} className="h-3.5 w-3.5 accent-primary cursor-pointer" />
                            Visible
                          </label>
                          {form.steps.length > 1 && (
                            <button type="button" onClick={() => removeStep(idx)} className="p-1 rounded text-muted-foreground hover:text-destructive cursor-pointer ml-1">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS}>Fallback Icon</label>
                          <CategoryIconPicker value={step.icon || 'Sparkles'} onSelect={(name) => updateStep(idx, { icon: name || 'Sparkles' })} />
                        </div>
                        <FormField label="Step Title" required>
                          <Input value={step.title} onChange={(e) => updateStep(idx, { title: e.target.value })} maxLength={120} />
                        </FormField>
                      </div>

                      <FormField label="Description">
                        <textarea value={step.description} onChange={(e) => updateStep(idx, { description: e.target.value })} maxLength={500} className={TEXTAREA_CLASS} />
                      </FormField>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {step.imageUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={step.imageUrl} alt={step.title} className="h-12 w-12 rounded-md object-contain border border-border bg-background" />
                        )}
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium cursor-pointer">
                          {uploadingIdx === idx ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                          {step.imageUrl ? 'Replace Image' : 'Upload Image'}
                          <input type="file" accept="image/*" onChange={(e) => handleStepImageUpload(idx, e)} disabled={uploadingIdx !== null} className="hidden" />
                        </label>
                        {step.imageUrl && (
                          <button type="button" onClick={() => updateStep(idx, { imageUrl: '' })} className="text-xs text-destructive hover:underline cursor-pointer">
                            Remove Image
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {activeTab === 'layout' && (
            <Card className="p-5 sm:p-6 border-border bg-card space-y-5">
              <h2 className="text-sm font-semibold text-foreground">Layout &amp; Spacing</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label={`Max Width (${form.layout.maxWidth}px)`}>
                  <input type="range" min={800} max={1800} step={40} value={form.layout.maxWidth} onChange={(e) => setNested('layout', 'maxWidth', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Step Gap (${form.layout.stepGap}px)`}>
                  <input type="range" min={12} max={96} step={4} value={form.layout.stepGap} onChange={(e) => setNested('layout', 'stepGap', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Desktop Padding Y (${form.layout.paddingYDesktop}px)`}>
                  <input type="range" min={0} max={200} step={4} value={form.layout.paddingYDesktop} onChange={(e) => setNested('layout', 'paddingYDesktop', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Mobile Padding Y (${form.layout.paddingYMobile}px)`}>
                  <input type="range" min={0} max={160} step={4} value={form.layout.paddingYMobile} onChange={(e) => setNested('layout', 'paddingYMobile', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Desktop Image Size (${form.layout.imageSizeDesktop}px)`}>
                  <input type="range" min={140} max={440} step={10} value={form.layout.imageSizeDesktop} onChange={(e) => setNested('layout', 'imageSizeDesktop', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
                <FormField label={`Mobile Image Size (${form.layout.imageSizeMobile}px)`}>
                  <input type="range" min={120} max={340} step={10} value={form.layout.imageSizeMobile} onChange={(e) => setNested('layout', 'imageSizeMobile', Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                </FormField>
              </div>
              <div className="flex flex-wrap gap-6 pt-2 border-t border-border/60">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                  <input type="checkbox" checked={Boolean(form.layout.showConnectors)} onChange={(e) => setNested('layout', 'showConnectors', e.target.checked)} className="h-4 w-4 accent-primary cursor-pointer" />
                  Show Desktop Number Connectors
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                  <input type="checkbox" checked={Boolean(form.layout.showHeartDivider)} onChange={(e) => setNested('layout', 'showHeartDivider', e.target.checked)} className="h-4 w-4 accent-primary cursor-pointer" />
                  Show Heart Divider
                </label>
              </div>
            </Card>
          )}

          {activeTab === 'style' && (
            <>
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
                  <FormField label="Heading Weight">
                    <CmsSelect
                      value={form.typography.headingWeight}
                      onValueChange={(v) => setNested('typography', 'headingWeight', v)}
                      options={[
                        { value: 'normal', label: 'Normal' },
                        { value: 'medium', label: 'Medium' },
                        { value: 'semibold', label: 'Semibold' },
                        { value: 'bold', label: 'Bold' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Desktop Heading Size">
                    <CmsSelect
                      value={form.typography.headingSizeDesktop}
                      onValueChange={(v) => setNested('typography', 'headingSizeDesktop', v)}
                      options={[
                        { value: 'md', label: 'Medium' },
                        { value: 'lg', label: 'Large' },
                        { value: 'xl', label: 'Extra Large' },
                        { value: '2xl', label: '2XL' },
                      ]}
                    />
                  </FormField>
                  <FormField label="Mobile Heading Size">
                    <CmsSelect
                      value={form.typography.headingSizeMobile}
                      onValueChange={(v) => setNested('typography', 'headingSizeMobile', v)}
                      options={[
                        { value: 'sm', label: 'Small' },
                        { value: 'md', label: 'Medium' },
                        { value: 'lg', label: 'Large' },
                        { value: 'xl', label: 'Extra Large' },
                      ]}
                    />
                  </FormField>
                </div>
              </Card>

              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <h2 className="text-sm font-semibold text-foreground">Colors</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ColorInput label="Page Background" value={form.colors.pageBg} fallback="#F8F6F2" onChange={(v) => setNested('colors', 'pageBg', v)} />
                  <ColorInput label="Heading Color" value={form.colors.heading} fallback="#182235" onChange={(v) => setNested('colors', 'heading', v)} />
                  <ColorInput label="Subheading Color" value={form.colors.subheading} fallback="#737373" onChange={(v) => setNested('colors', 'subheading', v)} />
                  <ColorInput label="Step Number Background" value={form.colors.stepNumberBg} fallback="#F2EBDD" onChange={(v) => setNested('colors', 'stepNumberBg', v)} />
                  <ColorInput label="Step Title Color" value={form.colors.stepTitle} fallback="#182235" onChange={(v) => setNested('colors', 'stepTitle', v)} />
                  <ColorInput label="Step Description Color" value={form.colors.stepDescription} fallback="#6D6D6D" onChange={(v) => setNested('colors', 'stepDescription', v)} />
                  <ColorInput label="CTA Background" value={form.colors.ctaBg} fallback="#0D1B33" onChange={(v) => setNested('colors', 'ctaBg', v)} />
                  <ColorInput label="CTA Text" value={form.colors.ctaText} fallback="#FFFFFF" onChange={(v) => setNested('colors', 'ctaText', v)} />
                </div>
              </Card>
            </>
          )}
        </div>

        {/* RIGHT: Dedicated Live Preview */}
        <div className="xl:col-span-6 xl:sticky xl:top-6 min-w-0 space-y-4">
          <Card className="p-4 sm:p-5 border-border bg-card shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
                <Eye size={14} className="text-muted-foreground" /> Dedicated Page Preview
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

            <ScaledDedicatedPreview form={form} previewMode={previewMode} />

            <p className="text-[11px] text-muted-foreground text-center">
              Dedicated <code className="text-[11px]">/how-it-works</code> preview at {previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '1280px'}.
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
                    ? 'Publish Dedicated /how-it-works Page?'
                    : confirmModal === 'resetDraft'
                    ? 'Discard Unpublished Draft?'
                    : 'Reset to Original Factory Defaults?'}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {confirmModal === 'publish'
                    ? 'Updates only /how-it-works. The Homepage How It Works section will remain unchanged.'
                    : confirmModal === 'resetDraft'
                    ? 'Discards unpublished edits and restores the last published /how-it-works configuration.'
                    : 'Loads the original 3-step editorial defaults into draft (not yet published).'}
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
