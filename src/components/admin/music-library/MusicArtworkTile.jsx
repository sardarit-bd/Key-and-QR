'use client';

import { useState, useEffect } from 'react';
import { Music } from 'lucide-react';

const FALLBACK_PALETTES = [
  'from-indigo-500 via-purple-500 to-pink-500',
  'from-sky-500 via-cyan-500 to-teal-500',
  'from-amber-400 via-orange-500 to-rose-500',
  'from-emerald-500 via-teal-500 to-cyan-600',
  'from-violet-600 via-indigo-500 to-blue-500',
  'from-rose-500 via-fuchsia-500 to-indigo-500',
  'from-slate-700 via-slate-600 to-indigo-600',
];

function getPaletteIndex(seed = '') {
  const str = String(seed || 'music').toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash % FALLBACK_PALETTES.length;
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9 rounded-md',
  md: 'w-11 h-11 rounded-md',
  lg: 'w-12 h-12 rounded-lg',
};

export default function MusicArtworkTile({
  artworkUrl = null,
  title = '',
  category = '',
  isPlaying = false,
  size = 'md',
  className = '',
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [artworkUrl]);

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const gradient = FALLBACK_PALETTES[getPaletteIndex(category || title)];
  const showImage = Boolean(artworkUrl && !imgError);

  return (
    <div
      className={`relative shrink-0 overflow-hidden shadow-xs border border-black/5 dark:border-white/10 ${sizeClass} ${className}`}
    >
      {showImage ? (
        <img
          src={artworkUrl}
          alt={title ? `${title} artwork` : 'Track artwork'}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white/95 select-none`}
          aria-hidden="true"
        >
          <Music size={size === 'sm' ? 15 : 18} strokeWidth={2.2} />
        </div>
      )}

      {isPlaying && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 right-1 w-2 h-2 rounded-full bg-primary-foreground shadow-sm ring-2 ring-primary animate-pulse"
        />
      )}
    </div>
  );
}
