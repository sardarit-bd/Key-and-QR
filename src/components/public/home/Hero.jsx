"use client";

import { useState, useEffect } from "react";
import { useHeroContent } from "@/hooks/dashboard/useAdminHero";
import HeroRenderer from "./HeroRenderer";

export default function HeroSection({
    ctaLink = "/shop",
    secondaryCtaLink = "/how-it-works",
}) {
    const [isMobile, setIsMobile] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
    const { data: hero } = useHeroContent();

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        setPrefersReducedMotion(mq.matches);
        const onChange = (e) => setPrefersReducedMotion(e.matches);
        mq.addEventListener?.("change", onChange);
        return () => mq.removeEventListener?.("change", onChange);
    }, []);

    return (
        <HeroRenderer
            config={hero}
            isMobile={isMobile}
            prefersReducedMotion={prefersReducedMotion}
            ctaLink={ctaLink}
            secondaryCtaLink={secondaryCtaLink}
        />
    );
}
