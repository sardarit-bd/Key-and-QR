// Pure deterministic resolvers for How It Works CMS (shared by public page & Admin preview).

export const DEFAULT_HOW_IT_WORKS_STEPS = [
  {
    title: 'Scan',
    description: 'Use your phone to scan the tag inside the shell charm.',
    icon: 'ScanLine',
    imageUrl: '',
    order: 1,
    enabled: true,
  },
  {
    title: 'Discover',
    description: 'Get a new quote, message, or daily inspiration.',
    icon: 'SunMedium',
    imageUrl: '',
    order: 2,
    enabled: true,
  },
  {
    title: 'Save',
    description: 'Save your favorites and write reflections that matter.',
    icon: 'Bookmark',
    imageUrl: '',
    order: 3,
    enabled: true,
  },
  {
    title: 'Inspire',
    description: 'Share inspiration or send a message to someone special.',
    icon: 'Send',
    imageUrl: '',
    order: 4,
    enabled: true,
  },
];

export const DEFAULT_HOW_IT_WORKS_CONFIG = {
  enabled: true,
  mode: 'steps',
  heading: 'How It Works',
  subheading: 'Simple steps. Meaningful moments.',
  steps: DEFAULT_HOW_IT_WORKS_STEPS,
  video: {
    url: '',
    publicId: '',
    posterUrl: '',
    autoplay: false,
    muted: true,
    loop: true,
    controls: true,
  },
};

export function resolveHowItWorksConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const enabled = src.enabled !== undefined ? Boolean(src.enabled) : true;
  const mode = src.mode === 'video' ? 'video' : 'steps';
  const heading =
    typeof src.heading === 'string' && src.heading.trim() !== ''
      ? src.heading.trim()
      : DEFAULT_HOW_IT_WORKS_CONFIG.heading;
  const subheading =
    typeof src.subheading === 'string' && src.subheading.trim() !== ''
      ? src.subheading.trim()
      : DEFAULT_HOW_IT_WORKS_CONFIG.subheading;

  const rawSteps = Array.isArray(src.steps) && src.steps.length > 0 ? src.steps : DEFAULT_HOW_IT_WORKS_STEPS;
  const steps = rawSteps
    .filter((s) => s && s.enabled !== false)
    .map((s, idx) => ({
      id: s._id || `${idx + 1}-${s.title || 'step'}`,
      title: typeof s.title === 'string' ? s.title.trim() : '',
      description: typeof s.description === 'string' ? s.description.trim() : '',
      icon: typeof s.icon === 'string' && s.icon.trim() ? s.icon.trim() : 'Sparkles',
      imageUrl: typeof s.imageUrl === 'string' ? s.imageUrl.trim() : '',
      order: Number.isFinite(Number(s.order)) ? Number(s.order) : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);

  const rawVideo = src.video && typeof src.video === 'object' ? src.video : {};
  const video = {
    url: typeof rawVideo.url === 'string' ? rawVideo.url.trim() : '',
    publicId: typeof rawVideo.publicId === 'string' ? rawVideo.publicId.trim() : '',
    posterUrl: typeof rawVideo.posterUrl === 'string' ? rawVideo.posterUrl.trim() : '',
    autoplay: Boolean(rawVideo.autoplay),
    muted: rawVideo.muted !== undefined ? Boolean(rawVideo.muted) : true,
    loop: rawVideo.loop !== undefined ? Boolean(rawVideo.loop) : true,
    controls: rawVideo.controls !== undefined ? Boolean(rawVideo.controls) : true,
  };

  return { enabled, mode, heading, subheading, steps, video };
}

/**
 * Resolve safe HTML5 video playback attributes respecting browser autoplay policies
 * and user prefers-reduced-motion settings.
 */
export function resolveHowItWorksVideoAttrs(video, { prefersReducedMotion = false, isPreview = false } = {}) {
  const autoPlay = Boolean(video?.autoplay) && !prefersReducedMotion && !isPreview;
  // Browsers block unmuted autoplay; always enforce muted when autoPlay is enabled.
  const muted = autoPlay ? true : Boolean(video?.muted);
  const loop = Boolean(video?.loop);
  const controls = video?.controls !== undefined ? Boolean(video.controls) : true;

  return {
    autoPlay,
    muted,
    loop,
    controls,
    playsInline: true,
    preload: 'metadata',
  };
}
