'use client';

import { useEffect, useState } from 'react';
import { useHowItWorksContent } from '@/hooks/dashboard/useAdminHero';
import { resolveHeroViewport } from './heroStyle.utils';
import HowItWorksRenderer from './HowItWorksRenderer';

export default function HowItWorksSection() {
  const [viewport, setViewport] = useState('desktop');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const { data: howItWorks } = useHowItWorksContent();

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
    <HowItWorksRenderer
      config={howItWorks}
      viewport={viewport}
      prefersReducedMotion={prefersReducedMotion}
    />
  );
}
