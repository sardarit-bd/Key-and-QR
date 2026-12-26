'use client';

import { useRef, useEffect } from 'react';
import { Quote as QuoteIcon } from 'lucide-react';

const MAX_LENGTH = 500;

/**
 * Quote Writer — Light/Dark theme-compatible textarea with auto-resize and live counter.
 */
export default function QuoteWriter({ text, onChange }) {
  const textareaRef = useRef(null);

  // Auto-resize the textarea to fit content.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [text]);

  const remaining = MAX_LENGTH - text.length;
  const isNearLimit = remaining <= 50;

  return (
    <div className="relative">
      <div className="group relative overflow-hidden rounded-2xl bg-white dark:bg-neutral-950/90 border border-neutral-200 dark:border-white/20 shadow-sm p-4 md:p-5 transition-all duration-200 focus-within:ring-2 focus-within:ring-neutral-900/15 focus-within:border-neutral-400 dark:focus-within:ring-[#E6C79C]/25 dark:focus-within:border-[#E6C79C]/65">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex shrink-0 text-neutral-400 dark:text-[#EFE7DC]/85">
            <QuoteIcon size={18} fill="currentColor" stroke="none" />
          </span>

          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => onChange(e.target.value)}
            maxLength={MAX_LENGTH}
            rows={5}
            placeholder="Write your quote here..."
            aria-label="Quote text"
            className="block w-full resize-none border-0 bg-transparent p-0 text-[15px] leading-[1.6] text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-400 focus:outline-none focus:ring-0 sm:text-[16px] sm:leading-[1.7]"
          />
        </div>

        {/* Live character counter */}
        <div className="mt-3 flex items-center justify-end">
          <span
            className={`text-xs tabular-nums ${
              isNearLimit
                ? 'text-neutral-900 dark:text-[#F3DEC0] font-medium'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            {text.length} / {MAX_LENGTH}
          </span>
        </div>
      </div>
    </div>
  );
}
