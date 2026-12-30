'use client';

import { useEffect, useState } from 'react';
import { useHowItWorksPageContent } from '@/hooks/dashboard/useAdminHero';
import { resolveHeroViewport } from '@/components/public/home/heroStyle.utils';
import HowItWorksPageRenderer from '@/components/public/how-it-works/HowItWorksPageRenderer';

export default function HowItWorksPage() {
  const { data: pageConfig } = useHowItWorksPageContent();
  const [viewport, setViewport] = useState('desktop');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const updateViewport = () => setViewport(resolveHeroViewport(window.innerWidth));
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return (
    <HowItWorksPageRenderer
      config={pageConfig}
      viewport={viewport}
      prefersReducedMotion={prefersReducedMotion}
    />
  );
}
