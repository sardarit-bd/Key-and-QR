"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { DEFAULT_RETURN_POLICY } from "@/config/returnPolicy.default";

function renderParagraphWithEmailLink(text) {
  const email = "miftvtheo@gmail.com";
  if (typeof text !== "string" || !text.includes(email)) {
    return text;
  }
  const parts = text.split(email);
  return parts.map((part, idx) => (
    <span key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <a
          href={`mailto:${email}`}
          className="font-medium underline underline-offset-2 text-foreground hover:opacity-80 transition-opacity"
        >
          {email}
        </a>
      )}
    </span>
  ));
}

export default function ReturnPolicyView() {
  const [policy, setPolicy] = useState(DEFAULT_RETURN_POLICY);

  useEffect(() => {
    let active = true;
    api
      .get("/content/return-policy")
      .then((res) => {
        const data = res?.data?.data;
        if (active && data && data.title && Array.isArray(data.sections) && data.sections.length > 0) {
          setPolicy(data);
        }
      })
      .catch(() => {
        // Keep exact default policy content on network/API failure
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-background text-foreground py-16 sm:py-24 px-4 sm:px-6 transition-colors duration-200">
      <div className="max-w-3xl mx-auto">
        <div className="mb-10 border-b border-border pb-8">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-foreground-tertiary mb-3">
            myInspireTag
          </p>
          <h1
            className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground"
            style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
          >
            {policy.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-foreground-secondary">
            {renderParagraphWithEmailLink(policy.intro)}
          </p>
        </div>

        <div className="space-y-10">
          {policy.sections.map((section, sectionIdx) => (
            <section key={`${section.heading}-${sectionIdx}`} className="space-y-3.5">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                {section.heading}
              </h2>
              <div className="space-y-3 text-sm sm:text-base leading-relaxed text-foreground-secondary">
                {section.paragraphs.map((paragraph, pIdx) => (
                  <p key={pIdx}>{renderParagraphWithEmailLink(paragraph)}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-wrap items-center justify-between gap-4 text-sm text-foreground-tertiary">
          <Link
            href="/shop"
            className="font-medium text-foreground hover:opacity-80 underline underline-offset-4 transition-opacity"
          >
            ← Back to Shop
          </Link>
          <a
            href="mailto:miftvtheo@gmail.com"
            className="font-medium text-foreground hover:opacity-80 underline underline-offset-4 transition-opacity"
          >
            Contact Support
          </a>
        </div>
      </div>
    </main>
  );
}
