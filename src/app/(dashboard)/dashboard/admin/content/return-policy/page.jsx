"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { DEFAULT_RETURN_POLICY } from "@/config/returnPolicy.default";
import { Plus, Trash2, Save, ExternalLink, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminReturnPolicyPage() {
  const [title, setTitle] = useState(DEFAULT_RETURN_POLICY.title);
  const [intro, setIntro] = useState(DEFAULT_RETURN_POLICY.intro);
  const [sections, setSections] = useState(DEFAULT_RETURN_POLICY.sections);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/content/return-policy")
      .then((res) => {
        const data = res?.data?.data;
        if (active && data) {
          setTitle(data.title || DEFAULT_RETURN_POLICY.title);
          setIntro(data.intro || DEFAULT_RETURN_POLICY.intro);
          setSections(
            Array.isArray(data.sections) && data.sections.length > 0
              ? data.sections
              : DEFAULT_RETURN_POLICY.sections
          );
        }
      })
      .catch(() => {
        toast.error("Failed to load Return & Refund Policy. Showing defaults.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateSectionHeading = (sectionIdx, value) => {
    setSections((prev) =>
      prev.map((sec, idx) => (idx === sectionIdx ? { ...sec, heading: value } : sec))
    );
  };

  const updateParagraph = (sectionIdx, pIdx, value) => {
    setSections((prev) =>
      prev.map((sec, idx) =>
        idx === sectionIdx
          ? {
              ...sec,
              paragraphs: sec.paragraphs.map((p, i) => (i === pIdx ? value : p)),
            }
          : sec
      )
    );
  };

  const addParagraph = (sectionIdx) => {
    setSections((prev) =>
      prev.map((sec, idx) =>
        idx === sectionIdx ? { ...sec, paragraphs: [...sec.paragraphs, ""] } : sec
      )
    );
  };

  const removeParagraph = (sectionIdx, pIdx) => {
    setSections((prev) =>
      prev.map((sec, idx) =>
        idx === sectionIdx
          ? { ...sec, paragraphs: sec.paragraphs.filter((_, i) => i !== pIdx) }
          : sec
      )
    );
  };

  const addSection = () => {
    setSections((prev) => [...prev, { heading: "New Section", paragraphs: [""] }]);
  };

  const removeSection = (sectionIdx) => {
    setSections((prev) => prev.filter((_, idx) => idx !== sectionIdx));
  };

  const handleResetDefaults = () => {
    setTitle(DEFAULT_RETURN_POLICY.title);
    setIntro(DEFAULT_RETURN_POLICY.intro);
    setSections(
      DEFAULT_RETURN_POLICY.sections.map((s) => ({
        heading: s.heading,
        paragraphs: [...s.paragraphs],
      }))
    );
    toast.success("Loaded default policy text. Click Save Changes to publish.");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const cleanedSections = sections
      .map((s) => ({
        heading: (s.heading || "").trim(),
        paragraphs: (s.paragraphs || []).map((p) => (p || "").trim()).filter(Boolean),
      }))
      .filter((s) => s.heading && s.paragraphs.length > 0);

    if (!title.trim() || !intro.trim() || cleanedSections.length === 0) {
      toast.error("Title, intro, and at least one section with a paragraph are required.");
      return;
    }

    setSaving(true);
    try {
      await api.put("/content/return-policy", {
        title: title.trim(),
        intro: intro.trim(),
        sections: cleanedSections,
      });
      setSections(cleanedSections);
      toast.success("Return & Refund Policy updated successfully");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update Return & Refund Policy");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="h-8 w-64 rounded bg-muted animate-pulse mb-4" />
        <div className="h-40 w-full rounded-xl bg-muted animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Return &amp; Refund Policy</h1>
          <p className="text-sm text-foreground-secondary mt-1">
            Edit the published Return &amp; Refund Policy displayed at{" "}
            <span className="font-mono text-xs">/return-policy</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/return-policy"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <ExternalLink size={14} />
            View Public Page
          </Link>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            Reset to Default
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-foreground-tertiary mb-1.5">
              Page Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-foreground-tertiary mb-1.5">
              Introduction
            </label>
            <textarea
              rows={3}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </div>
        </div>

        <div className="space-y-4">
          {sections.map((section, sectionIdx) => (
            <div key={sectionIdx} className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={section.heading}
                  onChange={(e) => updateSectionHeading(sectionIdx, e.target.value)}
                  placeholder="Section heading"
                  className="flex-1 rounded-lg border border-border bg-background px-3.5 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  required
                />
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSection(sectionIdx)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-2 text-xs text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    aria-label="Remove section"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {section.paragraphs.map((paragraph, pIdx) => (
                  <div key={pIdx} className="flex items-start gap-2">
                    <textarea
                      rows={3}
                      value={paragraph}
                      onChange={(e) => updateParagraph(sectionIdx, pIdx, e.target.value)}
                      placeholder="Paragraph text..."
                      className="flex-1 rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      required
                    />
                    {section.paragraphs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeParagraph(sectionIdx, pIdx)}
                        className="mt-1 inline-flex items-center justify-center rounded-lg border border-border p-2 text-foreground-tertiary hover:text-red-500 hover:border-red-500/30 transition-colors cursor-pointer"
                        aria-label="Remove paragraph"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => addParagraph(sectionIdx)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-secondary hover:text-foreground transition-colors cursor-pointer"
              >
                <Plus size={14} />
                Add Paragraph
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <Plus size={15} />
            Add Section
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground text-background px-5 py-2.5 text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
          >
            <Save size={15} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
