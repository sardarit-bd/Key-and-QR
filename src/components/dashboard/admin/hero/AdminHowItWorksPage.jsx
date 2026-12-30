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
  Film,
  Monitor,
  Tablet,
  Smartphone,
  ArrowUp,
  ArrowDown,
  Rocket,
  Undo2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import Card from '@/components/dashboard/user/dashboard/Card';
import { Input } from '@/components/ui/input';
import {
  useHowItWorksDraft,
  useSaveHowItWorksDraft,
  usePublishHowItWorksDraft,
  useResetHowItWorksDraft,
  useResetHowItWorksToDefaults,
  useUploadHeroImage,
} from '@/hooks/dashboard/useAdminHero';
import useProfileUnsavedGuard from '@/components/dashboard/shared/profile/useProfileUnsavedGuard';
import heroService from '@/services/hero-service/hero.service';
import CategoryIconPicker from '@/components/dashboard/admin/categories/CategoryIconPicker';
import HowItWorksRenderer from '@/components/public/home/HowItWorksRenderer';
import {
  DEFAULT_HOW_IT_WORKS_CONFIG,
  DEFAULT_HOW_IT_WORKS_STEPS,
} from '@/components/public/home/howItWorks.utils';
import {
  validateHeroVideoFile,
  buildCloudinaryVideoUploadPayload,
} from '@/components/public/home/heroMedia.utils';

const TEXTAREA_CLASS =
  'w-full px-3 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 transition-colors min-h-[72px]';
const LABEL_CLASS = 'block text-xs font-medium text-muted-foreground mb-1.5';

const TABS = [
  { id: 'content', label: 'Content & Steps', icon: FileText },
  { id: 'media', label: 'Media & Video', icon: Film },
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

function buildFormFromSnapshot(raw) {
  const src = raw && typeof raw === 'object' ? raw : DEFAULT_HOW_IT_WORKS_CONFIG;
  const steps =
    Array.isArray(src.steps) && src.steps.length > 0
      ? src.steps.map((s, idx) => ({
          title: s.title || '',
          description: s.description || '',
          icon: s.icon || 'Sparkles',
          imageUrl: s.imageUrl || '',
          order: s.order !== undefined ? Number(s.order) : idx + 1,
          enabled: s.enabled !== false,
        }))
      : DEFAULT_HOW_IT_WORKS_STEPS.map((s) => ({ ...s }));

  return {
    enabled: src.enabled !== undefined ? Boolean(src.enabled) : true,
    mode: src.mode === 'video' ? 'video' : 'steps',
    heading: src.heading ?? DEFAULT_HOW_IT_WORKS_CONFIG.heading,
    subheading: src.subheading ?? DEFAULT_HOW_IT_WORKS_CONFIG.subheading,
    steps,
    video: {
      url: src.video?.url || '',
      publicId: src.video?.publicId || '',
      posterUrl: src.video?.posterUrl || '',
      autoplay: Boolean(src.video?.autoplay),
      muted: src.video?.muted !== undefined ? Boolean(src.video.muted) : true,
      loop: src.video?.loop !== undefined ? Boolean(src.video.loop) : true,
      controls: src.video?.controls !== undefined ? Boolean(src.video.controls) : true,
    },
  };
}

function buildHowItWorksPayload(form) {
  return {
    enabled: Boolean(form.enabled),
    mode: form.mode === 'video' ? 'video' : 'steps',
    heading: (form.heading || '').trim(),
    subheading: (form.subheading || '').trim(),
    steps: (form.steps || []).map((s, idx) => ({
      title: (s.title || '').trim(),
      description: (s.description || '').trim(),
      icon: s.icon || 'Sparkles',
      imageUrl: (s.imageUrl || '').trim(),
      order: idx + 1,
      enabled: s.enabled !== false,
    })),
    video: {
      url: (form.video?.url || '').trim(),
      publicId: (form.video?.publicId || '').trim(),
      posterUrl: (form.video?.posterUrl || '').trim(),
      autoplay: Boolean(form.video?.autoplay),
      muted: form.video?.muted !== undefined ? Boolean(form.video.muted) : true,
      loop: form.video?.loop !== undefined ? Boolean(form.video.loop) : true,
      controls: form.video?.controls !== undefined ? Boolean(form.video.controls) : true,
    },
  };
}

function validateHowItWorksForm(form) {
  if (!form.heading?.trim()) return 'Section heading is required.';
  if (!Array.isArray(form.steps) || form.steps.length < 1 || form.steps.length > 8) {
    return 'Steps must contain between 1 and 8 items.';
  }
  for (let i = 0; i < form.steps.length; i++) {
    if (!form.steps[i].title?.trim()) {
      return `Step #${i + 1} title is required.`;
    }
  }
  if (form.mode === 'steps') {
    const enabledCount = form.steps.filter((s) => s.enabled !== false).length;
    if (enabledCount === 0) {
      return 'At least one step must be enabled in Steps Mode.';
    }
  }
  if (form.mode === 'video' && !form.video?.url?.trim()) {
    return 'Please upload a demonstration video before saving in Video Mode.';
  }
  return null;
}

function ScaledHowItWorksPreview({ form, previewMode }) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(520);
  const [contentHeight, setContentHeight] = useState(480);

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
          <HowItWorksRenderer config={form} viewport={previewMode} isPreview />
        </div>
      </div>
    </div>
  );
}

export default function AdminHowItWorksPage() {
  const { data: draftEnvelope, isLoading, isError, error, refetch } = useHowItWorksDraft();
  const saveDraftMutation = useSaveHowItWorksDraft();
  const publishMutation = usePublishHowItWorksDraft();
  const resetDraftMutation = useResetHowItWorksDraft();
  const resetDefaultsMutation = useResetHowItWorksToDefaults();
  const uploadImage = useUploadHeroImage();

  const [activeTab, setActiveTab] = useState('content');
  const [form, setForm] = useState(null);
  const [loadedSerialized, setLoadedSerialized] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop');
  const [confirmModal, setConfirmModal] = useState(null); // 'publish' | 'resetDraft' | 'resetDefaults' | null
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

  const setVideoField = useCallback((field, val) => {
    setForm((prev) => (prev ? { ...prev, video: { ...prev.video, [field]: val } } : prev));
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
    if (!form || form.steps.length >= 8) {
      toast.error('Maximum of 8 steps allowed.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          title: `Step ${prev.steps.length + 1}`,
          description: '',
          icon: 'Sparkles',
          imageUrl: '',
          order: prev.steps.length + 1,
          enabled: true,
        },
      ],
    }));
  };

  const removeStep = (index) => {
    if (!form || form.steps.length <= 1) {
      toast.error('At least 1 step is required.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      steps: prev.steps
        .filter((_, i) => i !== index)
        .map((s, idx) => ({ ...s, order: idx + 1 })),
    }));
  };

  const moveStep = (index, dir) => {
    if (!form) return;
    const target = index + dir;
    if (target < 0 || target >= form.steps.length) return;
    setForm((prev) => {
      const steps = [...prev.steps];
      [steps[index], steps[target]] = [steps[target], steps[index]];
      return { ...prev, steps: steps.map((s, idx) => ({ ...s, order: idx + 1 })) };
    });
  };

  const handleStepImageUpload = async (index, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingSlot(`step_${index}`);
    try {
      const res = await uploadImage.mutateAsync(file);
      const url = res?.url || res?.data?.url;
      if (!url) throw new Error('Image upload did not return a URL.');
      updateStep(index, { imageUrl: url });
      toast.success(`Step #${index + 1} image uploaded.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Step image upload failed.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingSlot('poster');
    try {
      const res = await uploadImage.mutateAsync(file);
      const url = res?.url || res?.data?.url;
      if (!url) throw new Error('Poster upload did not return a URL.');
      setVideoField('posterUrl', url);
      toast.success('Video poster uploaded.');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Poster upload failed.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateHeroVideoFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setUploadingSlot('video');
    setVideoProgress(0);
    try {
      const sigRes = await heroService.getVideoUploadSignature('hero/how-it-works');
      const sig = sigRes?.data || sigRes;
      if (!sig?.signature || !sig?.cloudName) {
        throw new Error('Failed to obtain signed upload credentials.');
      }
      setServerSizeEnforcement(Boolean(sig.serverSizeEnforcement));

      const { endpoint, fields } = buildCloudinaryVideoUploadPayload(sig);
      const formData = new FormData();
      formData.append('file', file);
      Object.entries(fields).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') formData.append(k, String(v));
      });

      const uploaded = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', endpoint);
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            setVideoProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        };
        xhr.onload = () => {
          try {
            const json = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300 && json.secure_url) {
              resolve(json);
            } else {
              reject(new Error(json?.error?.message || 'Cloudinary video upload failed.'));
            }
          } catch {
            reject(new Error('Invalid response from Cloudinary.'));
          }
        };
        xhr.onerror = () => reject(new Error('Network error during video upload.'));
        xhr.send(formData);
      });

      setForm((prev) => ({
        ...prev,
        video: {
          ...prev.video,
          url: uploaded.secure_url,
          publicId: uploaded.public_id || '',
        },
      }));
      toast.success('Demonstration video uploaded.');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Video upload failed.');
    } finally {
      setUploadingSlot(null);
      setVideoProgress(0);
    }
  };

  const handleSaveDraft = async () => {
    if (!form || isBusy) return;
    const validationError = validateHowItWorksForm(form);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setIsSaving(true);
    try {
      const payload = buildHowItWorksPayload(form);
      const saved = await saveDraftMutation.mutateAsync({
        payload,
        expectedVersion: draftEnvelope?.version ?? null,
      });
      const synced = buildFormFromSnapshot(saved?.draft || payload);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      toast.success('How It Works draft saved.');
    } catch (err) {
      if (err?.response?.status === 409) {
        toast.error('Draft was updated in another session. Reloading latest draft…');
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
    const validationError = validateHowItWorksForm(form);
    if (validationError) {
      toast.error(validationError);
      setConfirmModal(null);
      return;
    }

    setIsSaving(true);
    try {
      if (hasUnsavedChanges) {
        await saveDraftMutation.mutateAsync({
          payload: buildHowItWorksPayload(form),
          expectedVersion: draftEnvelope?.version ?? null,
        });
      }
      const published = await publishMutation.mutateAsync();
      const synced = buildFormFromSnapshot(published?.published || form);
      setForm(synced);
      setLoadedSerialized(JSON.stringify(synced));
      setConfirmModal(null);
      toast.success('How It Works published live!');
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
      toast.success('Factory defaults loaded into draft (not yet published).');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to reset to defaults.');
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
      <Card className="p-6 border-destructive/40 bg-card text-center space-y-3">
        <p className="text-sm font-medium text-destructive">
          {error?.message || 'Failed to load How It Works CMS.'}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium cursor-pointer"
        >
          Retry
        </button>
      </Card>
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
              How It Works CMS
            </h1>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Manage Illustrated Steps or Demonstration Video mode with isolated Draft &amp; Publish.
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

      {/* Main Two-Column CMS Layout (stacks vertically below xl so sidebar + editor + preview never squeeze) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Editor */}
        <div className="xl:col-span-6 min-w-0 space-y-5">
          {/* Tabs */}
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

          {/* TAB 1: CONTENT & STEPS */}
          {activeTab === 'content' && (
            <>
              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
                  <h2 className="text-sm font-semibold text-foreground">Section Settings</h2>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.enabled)}
                      onChange={(e) => setField('enabled', e.target.checked)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    Section Enabled
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Section Eyebrow / Heading" required>
                    <Input
                      value={form.heading}
                      onChange={(e) => setField('heading', e.target.value)}
                      maxLength={200}
                      placeholder="How It Works"
                    />
                  </FormField>
                  <FormField label="Display Mode">
                    <div className="inline-flex w-full rounded-md border border-border bg-muted/40 p-0.5 text-xs">
                      {[
                        { id: 'steps', label: 'Illustrated Steps' },
                        { id: 'video', label: 'Demonstration Video' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setField('mode', m.id)}
                          className={`flex-1 py-2 rounded font-medium cursor-pointer transition-colors ${
                            form.mode === m.id
                              ? 'bg-primary text-primary-foreground'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </FormField>
                </div>

                <FormField label="Subheading">
                  <Input
                    value={form.subheading}
                    onChange={(e) => setField('subheading', e.target.value)}
                    maxLength={500}
                    placeholder="Simple steps. Meaningful moments."
                  />
                </FormField>
              </Card>

              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Illustrated Steps ({form.steps.length}/8)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Reorder, toggle visibility, or customize each step&apos;s icon and text.
                    </p>
                  </div>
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
                    <div
                      key={idx}
                      className={`rounded-xl border p-4 space-y-3 ${
                        step.enabled === false
                          ? 'border-border/60 bg-muted/10 opacity-70'
                          : 'border-border bg-muted/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                        <span className="text-xs font-semibold text-foreground">
                          #{idx + 1} {step.title || 'Untitled Step'}
                          {step.enabled === false && (
                            <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                              Hidden
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveStep(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move step up"
                            className="p-1 rounded border border-border bg-card hover:bg-muted disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveStep(idx, 1)}
                            disabled={idx === form.steps.length - 1}
                            aria-label="Move step down"
                            className="p-1 rounded border border-border bg-card hover:bg-muted disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground ml-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={step.enabled !== false}
                              onChange={(e) => updateStep(idx, { enabled: e.target.checked })}
                              className="h-3.5 w-3.5 accent-primary cursor-pointer"
                            />
                            Visible
                          </label>
                          {form.steps.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeStep(idx)}
                              aria-label="Remove step"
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
                            value={step.icon || 'Sparkles'}
                            onSelect={(name) => updateStep(idx, { icon: name || 'Sparkles' })}
                          />
                        </div>
                        <FormField label="Step Title" required>
                          <Input
                            value={step.title}
                            onChange={(e) => updateStep(idx, { title: e.target.value })}
                            maxLength={120}
                          />
                        </FormField>
                      </div>

                      <FormField label="Description">
                        <textarea
                          value={step.description}
                          onChange={(e) => updateStep(idx, { description: e.target.value })}
                          maxLength={500}
                          className={TEXTAREA_CLASS}
                        />
                      </FormField>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {/* TAB 2: MEDIA & VIDEO */}
          {activeTab === 'media' && (
            <>
              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <div className="border-b border-border/60 pb-3">
                  <h2 className="text-sm font-semibold text-foreground">Demonstration Video</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Direct signed upload to Cloudinary (<code className="text-[11px]">hero/how-it-works</code>). MP4/WebM up to 50 MB
                    {serverSizeEnforcement === false ? ' (client-side size check).' : '.'}
                  </p>
                </div>

                {form.video.url ? (
                  <video
                    src={form.video.url}
                    poster={form.video.posterUrl || undefined}
                    controls
                    muted
                    playsInline
                    className="w-full max-h-56 rounded-xl border border-border bg-black object-cover"
                  />
                ) : (
                  <div className="h-36 rounded-xl border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground">
                    No demonstration video uploaded yet.
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 cursor-pointer">
                    {uploadingSlot === 'video' ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    {uploadingSlot === 'video' ? `Uploading ${videoProgress}%` : 'Upload Video'}
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={handleVideoUpload}
                      disabled={Boolean(uploadingSlot)}
                      className="hidden"
                    />
                  </label>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground cursor-pointer">
                    {uploadingSlot === 'poster' ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    Upload Poster
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePosterUpload}
                      disabled={Boolean(uploadingSlot)}
                      className="hidden"
                    />
                  </label>

                  {form.video.url && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, video: { ...p.video, url: '', publicId: '' } }))}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-destructive/30 text-destructive text-xs font-medium hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 size={13} /> Remove Video
                    </button>
                  )}
                </div>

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
                        checked={Boolean(form.video[key])}
                        onChange={(e) => setVideoField(key, e.target.checked)}
                        className="h-4 w-4 accent-primary cursor-pointer"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </Card>

              <Card className="p-5 sm:p-6 border-border bg-card space-y-4">
                <div className="border-b border-border/60 pb-3">
                  <h2 className="text-sm font-semibold text-foreground">Optional Step Images</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Upload a custom image for any step, or remove it to fall back to the step icon.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {form.steps.map((step, idx) => (
                    <div key={idx} className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                      <p className="text-xs font-semibold text-foreground truncate">
                        #{idx + 1} {step.title || 'Untitled Step'}
                      </p>
                      {step.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={step.imageUrl}
                          alt={step.title}
                          className="h-24 w-24 mx-auto rounded-full object-cover border border-border"
                        />
                      ) : (
                        <div className="h-24 w-24 mx-auto rounded-full border border-dashed border-border flex items-center justify-center text-[11px] text-muted-foreground text-center px-2">
                          Uses icon
                        </div>
                      )}
                      <div className="flex justify-center gap-2">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium cursor-pointer">
                          {uploadingSlot === `step_${idx}` ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Upload size={12} />
                          )}
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleStepImageUpload(idx, e)}
                            disabled={Boolean(uploadingSlot)}
                            className="hidden"
                          />
                        </label>
                        {step.imageUrl && (
                          <button
                            type="button"
                            onClick={() => updateStep(idx, { imageUrl: '' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-destructive/30 text-destructive text-xs font-medium hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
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

            <ScaledHowItWorksPreview form={form} previewMode={previewMode} />

            <p className="text-[11px] text-muted-foreground text-center">
              Simulated at {previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '1280px'} using the shared HowItWorksRenderer.
            </p>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialogs */}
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
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {confirmModal === 'publish'
                    ? 'Publish How It Works Changes?'
                    : confirmModal === 'resetDraft'
                    ? 'Discard Unpublished Draft?'
                    : 'Reset to Factory Defaults?'}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {confirmModal === 'publish'
                    ? 'Your current How It Works configuration will become live on the public homepage immediately.'
                    : confirmModal === 'resetDraft'
                    ? 'All unpublished draft edits will be discarded and restored to the last published version.'
                    : 'Factory default 4-step content will be loaded into your draft. Live site will not change until you Publish.'}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-3.5 py-2 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground cursor-pointer"
              >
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
                {confirmModal === 'publish'
                  ? 'Confirm Publish'
                  : confirmModal === 'resetDraft'
                  ? 'Discard Draft'
                  : 'Load Defaults'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
