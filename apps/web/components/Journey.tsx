"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import { landing } from "@/content/landing.fr";
import { buildJourney } from "@/lib/journey";
import { initPreferences, usePreferences } from "@/lib/preferences";
import { getActiveIndex, useActiveIndex } from "@/lib/scroll-store";
import { ComfortPanel } from "@/components/ui/ComfortPanel";
import { Dock } from "@/components/ui/Dock";
import { Header } from "@/components/ui/Header";
import { Organisers } from "@/components/ui/Organisers";
import { Poster } from "@/components/ui/Poster";
import { Preloader } from "@/components/ui/Preloader";
import { Reveals } from "@/components/ui/Reveals";
import { ScrollDriver } from "@/components/ui/ScrollDriver";
import { StepSection } from "@/components/ui/StepSection";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false, loading: () => null });

export function Journey() {
  const steps = useMemo(
    () =>
      buildJourney(landing.sections, {
        id: landing.hero.id,
        nav: landing.hero.nav,
        title: landing.hero.title,
        body: landing.hero.lead,
        note: landing.hero.meta,
      }),
    [],
  );

  const active = useActiveIndex();
  const preferences = usePreferences();
  const [sceneReady, setSceneReady] = useState(false);
  const [wide, setWide] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [comfortOpen, setComfortOpen] = useState(false);

  useEffect(() => {
    initPreferences();
  }, []);

  // Le CTA suit le mur sur grand écran ; sur téléphone, il reste posé au bas de la section.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 48rem)");
    const sync = () => setWide(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Le chargement ne bloque jamais la page, même si WebGL échoue.
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  const markReady = useCallback(() => {
    setSceneReady(true);
    setLoaded(true);
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const target = steps[index];
      if (!target) return;
      const element = document.getElementById(target.section.id);
      if (!element) return;
      const reduce =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.dataset.reduce === "true";
      window.scrollTo({
        top: element.getBoundingClientRect().top + window.scrollY,
        behavior: reduce ? "auto" : "smooth",
      });
    },
    [steps],
  );

  const move = useCallback(
    (direction: -1 | 1) => {
      goTo(Math.min(steps.length - 1, Math.max(0, getActiveIndex() + direction)));
    },
    [goTo, steps.length],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;

      const current = getActiveIndex();
      let next = current;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = Math.min(steps.length - 1, current + 1);
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = Math.max(0, current - 1);
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = steps.length - 1;
      else return;

      event.preventDefault();
      goTo(next);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, steps.length]);

  return (
    <MotionConfig reducedMotion={preferences.reduceMotion ? "always" : "user"}>
      <a className="skip-link" href="#contenu">
        {landing.labels.skipContent}
      </a>

      <div className="pointer-events-none fixed inset-0 z-0">
        <Poster />
        <Suspense fallback={null}>
          <Scene count={steps.length} onReady={markReady} />
        </Suspense>
      </div>

      <ScrollDriver total={steps.length} />
      <Reveals total={steps.length} />

      <Header comfortOpen={comfortOpen} onToggleComfort={() => setComfortOpen((open) => !open)} />
      <ComfortPanel open={comfortOpen} onClose={() => setComfortOpen(false)} />

      <main id="contenu" tabIndex={-1} className="relative z-10">
        <div id="parcours">
          {steps.map((step, index) => (
            <StepSection
              key={step.section.id}
              step={step}
              total={steps.length}
              nextId={steps[index + 1]?.section.id ?? null}
              ctaAnchored={sceneReady && wide}
            />
          ))}
        </div>
        <Organisers />
      </main>

      <Dock steps={steps} active={active} onMove={move} onGoTo={goTo} />
      <Preloader ready={loaded} label={landing.labels.loading} />
    </MotionConfig>
  );
}
