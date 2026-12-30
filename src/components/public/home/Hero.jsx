"use client";

import { useState, useEffect } from "react";
import { useHeroContent } from "@/hooks/dashboard/useAdminHero";
import HeroRenderer from "./HeroRenderer";
import { resolveHeroViewport } from "./heroStyle.utils";

export default function HeroSection({
    ctaLink = "/shop",
    secondaryCtaLink = "/how-it-works",
}) {
    const [viewport, setViewport] = useState("desktop");
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
    const { data: hero, isLoading } = useHeroContent();

    useEffect(() => {
        const updateViewport = () => setViewport(resolveHeroViewport(window.innerWidth));
        updateViewport();
        window.addEventListener("resize", updateViewport);
        return () => window.removeEventListener("resize", updateViewport);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        setPrefersReducedMotion(mq.matches);
        const onChange = (e) => setPrefersReducedMotion(e.matches);
        mq.addEventListener?.("change", onChange);
        return () => mq.removeEventListener?.("change", onChange);
    }, []);

    // Never flash the legacy fallback Hero image/overlay while published CMS data is loading.
    if (isLoading && !hero) {
        return (
            <section
                aria-busy="true"
                aria-label="Loading hero"
                className="relative w-full min-h-[80vh] bg-[#FAF9F7]"
            />
        );
    }

    return (
        <HeroRenderer
            config={hero}
            viewport={viewport}
            isMobile={viewport === "mobile"}
            prefersReducedMotion={prefersReducedMotion}
            ctaLink={ctaLink}
            secondaryCtaLink={secondaryCtaLink}
        />
    );
}
