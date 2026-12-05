"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, MutableRefObject, PointerEvent, RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ChevronDown,
  Contrast,
  Minus,
  Plus,
  Type,
  X,
  Waypoints,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { detectQuality, type Quality } from "@/lib/quality";
import { WelcomeVoice } from "@/components/ui/WelcomeVoice";
import styles from "./inclusion-hero.module.css";

export type InclusionHeroStat = {
  value: number;
  label: string;
  suffix?: string;
};

export type InclusionHeroSection = {
  id: string;
  label: string;
};

export type InclusionHeroOrganizer = {
  name: string;
  logo: string;
};

export type InclusionHeroProps = {
  brand?: string;
  headline?: readonly [string, string];
  stats?: readonly InclusionHeroStat[];
  blurb?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  sections?: readonly InclusionHeroSection[];
  organizers?: readonly InclusionHeroOrganizer[];
  accent?: string;
  height?: string;
  quality?: "auto" | Quality;
  network?: boolean;
  className?: string;
};

type TextScale = "small" | "regular" | "large";
type Palette = "neutral" | "protanopia" | "deuteranopia" | "tritanopia";

type Point = {
  x: number;
  y: number;
  vx: number;
  vy: number;
};

type Rect = { l: number; t: number; r: number; b: number };
type ArtBox = { s: number; w: number; h: number; x: number; y: number };

const ART_W = 2000;
const ART_H = 792;
const STACK_BELOW = 720;
const SKY = [
  72, 72, 65, 50, 57, 57, 54, 52, 47, 46, 46, 44,
  45, 52, 57, 59, 64, 64, 61, 56, 54, 55, 56, 53,
  52, 51, 51, 51, 45, 48, 50, 52, 54, 10, 41, 46,
  27, 8, 38, 33, 25, 23, 20, 18, 16, 14, 13, 14,
];

const ORGANIZER_LOGOS = [
  "/logos/red-shalk.svg",
  "/logos/in-charge-madagascar.svg",
  "/logos/jci-antananarivo.svg",
] as const;

const LOCALES = [
  "fr",
  "mg",
  "en",
] as const;

const SETTINGS_KEY = "inclusion-hero:preferences";

function clearOfText(x: number, y: number, s: number, text: Rect[], pad: number) {
  const columnWidth = (ART_W / SKY.length) * s;
  for (const rect of text) {
    const first = Math.max(0, Math.floor((rect.l - pad - x) / columnWidth));
    const last = Math.min(SKY.length - 1, Math.floor((rect.r + pad - x) / columnWidth));
    for (let column = first; column <= last; column += 1) {
      if (y + (SKY[column] ?? ART_H) * s < rect.b + pad) return false;
    }
  }
  return true;
}

export function artBox(stageW: number, stageH: number, stacked: boolean, text: Rect[] = [], pad = 16): ArtBox {
  if (stacked) {
    const s = stageH / (ART_H * 0.97);
    const w = ART_W * s;
    return { s, w, h: ART_H * s, x: Math.min(0, stageW * 0.5 - w * 0.62), y: stageH - ART_H * s };
  }

  const sHi = Math.min((stageH * 1.04) / ART_H, (stageW * 1.12) / ART_W);
  const sLo = (stageH * 0.42) / ART_H;
  let best = { s: sLo, w: ART_W * sLo, h: ART_H * sLo, x: stageW - ART_W * sLo, y: stageH - ART_H * sLo };
  let bestArea = -1;

  for (let s = sHi; s >= sLo; s -= 0.005) {
    const w = ART_W * s;
    const h = ART_H * s;
    const y = stageH - h;
    if (y < -0.05 * h) continue;

    for (let bleed = 0; bleed <= w * 0.45; bleed += 4) {
      const x = stageW - w + bleed;
      if (!clearOfText(x, y, s, text, pad)) continue;
      const area = (Math.min(stageW, x + w) - Math.max(0, x)) * (stageH - Math.max(0, y));
      if (area > bestArea + 1) {
        bestArea = area;
        best = { s, w, h, x, y };
      }
      break;
    }
  }

  return best;
}

function randomPoint(width: number, height: number): Point {
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.14,
    vy: (Math.random() - 0.5) * 0.14,
  };
}

function HeroNetwork({
  quality,
  reducedMotion,
  enabled,
  artBox,
  canvasRef,
  pointerRef,
}: {
  quality: Quality;
  reducedMotion: boolean;
  enabled: boolean;
  artBox: ArtBox;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  pointerRef: MutableRefObject<{ x: number; y: number; active: boolean }>;
}) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context || !enabled || quality === "lite" || reducedMotion) return;

    let width = 0;
    let height = 0;
    let visible = false;
    let frame = 0;
    let points: Point[] = [];
    const count = quality === "high" ? 66 : 44;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const networkRgb = getComputedStyle(canvas).getPropertyValue("--network-rgb").trim() || "87, 94, 101";

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      points = Array.from({ length: count }, () => randomPoint(width, height));
    };

    const draw = () => {
      frame = 0;
      if (!visible || document.hidden) return;
      context.clearRect(0, 0, width, height);

      const maxDistance = quality === "high" ? 142 : 124;
      const maxDistanceSquared = maxDistance * maxDistance;
      const columns = Math.ceil(width / maxDistance) + 1;
      const buckets = new Map<number, number[]>();
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];
        if (!point) continue;

        point.x += point.vx;
        point.y += point.vy;
        if (point.x < 0 || point.x > width) point.vx *= -1;
        if (point.y < 0 || point.y > height) point.vy *= -1;

        const cellX = Math.floor(point.x / maxDistance);
        const cellY = Math.floor(point.y / maxDistance);
        const key = cellX + cellY * columns;
        const bucket = buckets.get(key);
        if (bucket) bucket.push(index);
        else buckets.set(key, [index]);
      }

      context.strokeStyle = `rgba(${networkRgb}, 0.08)`;
      context.lineWidth = 0.7;
      const inSky = (point: Point) => {
        if (point.x < artBox.x || point.x > artBox.x + artBox.w || artBox.s <= 0) return true;
        const column = Math.min(SKY.length - 1, Math.floor(((point.x - artBox.x) / artBox.w) * SKY.length));
        return point.y < artBox.y + (SKY[column] ?? ART_H) * artBox.s;
      };
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];
        if (!point || !inSky(point)) continue;
        const cellX = Math.floor(point.x / maxDistance);
        const cellY = Math.floor(point.y / maxDistance);

        for (let x = cellX - 1; x <= cellX + 1; x += 1) {
          for (let y = cellY - 1; y <= cellY + 1; y += 1) {
            const neighbors = buckets.get(x + y * columns);
            if (!neighbors) continue;
            for (const otherIndex of neighbors) {
              if (otherIndex <= index) continue;
              const other = points[otherIndex];
              if (!other || !inSky(other)) continue;
              const dx = other.x - point.x;
              const dy = other.y - point.y;
              if (dx * dx + dy * dy >= maxDistanceSquared) continue;
              context.beginPath();
              context.moveTo(point.x, point.y);
              context.lineTo(other.x, other.y);
              context.stroke();
            }
          }
        }
      }

      const pointer = pointerRef.current;
      if (pointer.active) {
        context.strokeStyle = `rgba(${networkRgb}, 0.16)`;
        context.lineWidth = 0.8;
      }
      for (const point of points) {
        if (!point || !inSky(point)) continue;
        if (pointer.active) {
          const dx = pointer.x - point.x;
          const dy = pointer.y - point.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared < 180 * 180) {
            point.x += dx * 0.0007;
            point.y += dy * 0.0007;
          }
        }

        context.beginPath();
        context.arc(point.x, point.y, 1.35, 0, Math.PI * 2);
        context.fillStyle = `rgba(${networkRgb}, 0.16)`;
        context.fill();

        if (pointer.active) {
          const dx = pointer.x - point.x;
          const dy = pointer.y - point.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared < 180 * 180) {
            context.beginPath();
            context.moveTo(point.x, point.y);
            context.lineTo(pointer.x, pointer.y);
            context.stroke();
          }
        }
      }

      frame = window.requestAnimationFrame(draw);
    };

    const start = () => {
      if (visible && !document.hidden && frame === 0) frame = window.requestAnimationFrame(draw);
    };
    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const visibilityChange = () => (document.hidden ? stop() : start());

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) start();
      else stop();
    });
    intersectionObserver.observe(canvas);
    document.addEventListener("visibilitychange", visibilityChange);

    return () => {
      stop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", visibilityChange);
    };
  }, [artBox, canvasRef, enabled, pointerRef, quality, reducedMotion]);

  if (!enabled || quality === "lite" || reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className={styles.network}
      aria-hidden="true"
    />
  );
}

export default function InclusionHero({
  brand,
  headline,
  stats,
  blurb,
  primaryCta,
  secondaryCta,
  sections,
  organizers,
  accent = "#3c87f7",
  height = "100svh",
  quality = "auto",
  network = true,
  className,
}: InclusionHeroProps) {
  const t = useTranslations("hero");
  const locale = useLocale();
  const router = useRouter();
  const [autoQuality, setAutoQuality] = useState<Quality>("lite");
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [textScale, setTextScale] = useState<TextScale>("regular");
  const [highContrast, setHighContrast] = useState(false);
  const [dyslexiaFont, setDyslexiaFont] = useState(false);
  const [palette, setPalette] = useState<Palette>("neutral");
  const [menuOpen, setMenuOpen] = useState(false);
  const [comfortOpen, setComfortOpen] = useState(false);
  const [box, setBox] = useState<ArtBox>({ s: 0, w: 0, h: 0, x: 0, y: 0 });
  const [artReady, setArtReady] = useState(false);
  const [sceneMissing, setSceneMissing] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const comfortButtonRef = useRef<HTMLButtonElement>(null);
  const firstSettingRef = useRef<HTMLButtonElement>(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const sceneXToRef = useRef<((value: number) => void) | null>(null);
  const sceneYToRef = useRef<((value: number) => void) | null>(null);
  const selectedQuality = quality === "auto" ? autoQuality : quality;
  const staticBackground = reduceMotion || systemReducedMotion;

  const resolvedBrand = brand ?? t("brand");
  const resolvedHeadline = headline ?? [t("headlineFirst"), t("headlineSecond")];
  const resolvedStats = useMemo<readonly InclusionHeroStat[]>(
    () =>
      stats ?? [
        { value: 48, label: t("stats.hours") },
        { value: 4, label: t("stats.values") },
        { value: 3, label: t("stats.organizers") },
      ],
    [stats, t],
  );
  const resolvedBlurb = blurb ?? t("blurb");
  const resolvedPrimaryCta = primaryCta ?? { label: t("primaryCta"), href: "/" };
  const resolvedSecondaryCta = secondaryCta ?? { label: t("secondaryCta"), href: "/install" };
  const resolvedSections = sections ?? [
    { id: "format", label: t("nav.format") },
    { id: "organizers", label: t("nav.organizers") },
    { id: "actions", label: t("nav.participate") },
  ];
  const resolvedOrganizers = organizers ?? [
    { name: t("organizers.redShalk"), logo: ORGANIZER_LOGOS[0] },
    { name: t("organizers.inCharge"), logo: ORGANIZER_LOGOS[1] },
    { name: t("organizers.jci"), logo: ORGANIZER_LOGOS[2] },
  ];

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const copy = copyRef.current;
    if (!root || !stage || !copy) return;

    let active = true;
    const measure = () => {
      if (!active) return;
      const stageRect = stage.getBoundingClientRect();
      const stacked = root.clientWidth < STACK_BELOW;
      const text: Rect[] = [];
      if (!stacked) {
        const appendRect = (rect: DOMRect) => {
          if (rect.width < 2 || rect.height < 2) return;
          text.push({
            l: rect.left - stageRect.left,
            t: rect.top - stageRect.top,
            r: rect.right - stageRect.left,
            b: rect.bottom - stageRect.top,
          });
        };
        copy.querySelectorAll<HTMLElement>(".headlineWord, .actions a").forEach((element) => {
          appendRect(element.getBoundingClientRect());
        });
        copy.querySelectorAll<HTMLElement>(".stats, .blurb").forEach((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          Array.from(range.getClientRects()).forEach(appendRect);
        });
        root.querySelectorAll<HTMLElement>(".organizers p, .organizers img").forEach((element) => {
          appendRect(element.getBoundingClientRect());
        });
      }
      const next = artBox(stageRect.width, stageRect.height, stacked, text, 20);
      setBox((previous) =>
        previous.s === next.s && previous.w === next.w && previous.h === next.h &&
        previous.x === next.x && previous.y === next.y
          ? previous
          : next,
      );
    };
    const show = () => {
      if (!active) return;
      measure();
      setArtReady(true);
    };

    measure();
    const lateReady = window.setTimeout(show, 1800);
    void document.fonts.ready.then(show, show);
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(stage);
    observer.observe(copy);
    return () => {
      active = false;
      window.clearTimeout(lateReady);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setSystemReducedMotion(media.matches);
    const qualityFrame = window.requestAnimationFrame(() => {
      setAutoQuality(detectQuality());
      updateMotion();
      try {
        const stored = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "null") as
          | Partial<{
              textScale: TextScale;
              highContrast: boolean;
              reduceMotion: boolean;
              dyslexiaFont: boolean;
              palette: Palette;
            }>
          | null;
        if (stored?.textScale === "small" || stored?.textScale === "regular" || stored?.textScale === "large") {
          setTextScale(stored.textScale);
        }
        if (typeof stored?.highContrast === "boolean") setHighContrast(stored.highContrast);
        if (typeof stored?.reduceMotion === "boolean") setReduceMotion(stored.reduceMotion);
        if (typeof stored?.dyslexiaFont === "boolean") setDyslexiaFont(stored.dyslexiaFont);
        if (
          stored?.palette === "neutral" ||
          stored?.palette === "protanopia" ||
          stored?.palette === "deuteranopia" ||
          stored?.palette === "tritanopia"
        ) {
          setPalette(stored.palette);
        }
      } catch {
        // Invalid or unavailable local storage leaves the accessible defaults in place.
      } finally {
        setPreferencesLoaded(true);
      }
    });
    media.addEventListener("change", updateMotion);

    return () => {
      window.cancelAnimationFrame(qualityFrame);
      media.removeEventListener("change", updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ textScale, highContrast, reduceMotion, dyslexiaFont, palette }),
      );
    } catch {
      // Preferences remain active for this page even when storage is disabled.
    }
  }, [dyslexiaFont, highContrast, palette, preferencesLoaded, reduceMotion, textScale]);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    if (staticBackground) root.style.scrollBehavior = "auto";
    else root.style.scrollBehavior = "";
    return () => {
      root.style.scrollBehavior = previous;
    };
  }, [staticBackground]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || staticBackground) return;
    const backdrop = backdropRef.current;
    const scene = sceneRef.current;
    sceneXToRef.current = scene ? gsap.quickTo(scene, "x", { duration: 0.38, ease: "power2.out" }) : null;
    sceneYToRef.current = scene ? gsap.quickTo(scene, "y", { duration: 0.38, ease: "power2.out" }) : null;
    gsap.registerPlugin(ScrollTrigger);
    const parallax = backdrop ? gsap.quickTo(backdrop, "y", { duration: 0.5, ease: "power1.out" }) : null;
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => parallax?.(-self.progress * 24),
    });

    return () => {
      trigger.kill();
      sceneXToRef.current = null;
      sceneYToRef.current = null;
      if (scene) gsap.killTweensOf(scene);
      if (backdrop) gsap.killTweensOf(backdrop);
    };
  }, [artReady, sceneMissing, staticBackground]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/variants-sketch-sw.js")
      .catch((error: unknown) => console.error("Could not register the sketch hero offline cache.", error));
  }, []);

  useEffect(() => {
    if (reduceMotion || systemReducedMotion) return;
    const root = rootRef.current;
    if (!root) return;
    const nodes = root.querySelectorAll<HTMLElement>("[data-count]");
    const animations: gsap.core.Tween[] = [];
    nodes.forEach((node) => {
      const target = Number(node.dataset.count);
      if (!Number.isFinite(target)) return;
      const counter = { value: 0 };
      node.textContent = "0";
      animations.push(
        gsap.to(counter, {
          value: target,
          duration: 1.1,
          ease: "power2.out",
          snap: { value: 1 },
          onUpdate: () => {
            node.textContent = String(Math.round(counter.value));
          },
        }),
      );
    });
    return () => animations.forEach((animation) => animation.kill());
  }, [reduceMotion, systemReducedMotion, resolvedStats]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuOpen) {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
      if (comfortOpen) {
        setComfortOpen(false);
        comfortButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [comfortOpen, menuOpen]);

  useEffect(() => {
    if (comfortOpen) firstSettingRef.current?.focus();
  }, [comfortOpen]);

  const saveSettings = useCallback(
    (patch: Partial<{ textScale: TextScale; highContrast: boolean; reduceMotion: boolean; dyslexiaFont: boolean; palette: Palette }>) => {
      if (patch.textScale) setTextScale(patch.textScale);
      if (typeof patch.highContrast === "boolean") setHighContrast(patch.highContrast);
      if (typeof patch.reduceMotion === "boolean") setReduceMotion(patch.reduceMotion);
      if (typeof patch.dyslexiaFont === "boolean") setDyslexiaFont(patch.dyslexiaFont);
      if (patch.palette) setPalette(patch.palette);
    },
    [],
  );

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (staticBackground) return;
    const bounds = canvasRef.current?.getBoundingClientRect();
    const rootBounds = rootRef.current?.getBoundingClientRect();
    if (!rootBounds) return;
    const pointerBounds = bounds ?? rootBounds;
    pointerRef.current.active = true;
    pointerRef.current.x = event.clientX - pointerBounds.left;
    pointerRef.current.y = event.clientY - pointerBounds.top;
    const x = Math.max(-1, Math.min(1, ((event.clientX - rootBounds.left) / rootBounds.width - 0.5) * 2));
    const y = Math.max(-1, Math.min(1, ((event.clientY - rootBounds.top) / rootBounds.height - 0.5) * 2));
    sceneXToRef.current?.(x * 8);
    sceneYToRef.current?.(y * 5);
  };

  const clearPointer = () => {
    pointerRef.current.active = false;
    sceneXToRef.current?.(0);
    sceneYToRef.current?.(0);
  };

  const customStyle: CSSProperties & { "--hero-accent"?: string; "--hero-height"?: string } = {
    "--hero-height": height,
  };
  if (accent) customStyle["--hero-accent"] = accent;

  return (
    <MotionConfig reducedMotion={staticBackground ? "always" : "user"}>
    <main
      ref={rootRef}
      lang={locale}
      className={`${styles.hero} inclusion-hero ${className ?? ""}`}
      style={customStyle}
      data-quality={selectedQuality}
      data-text-scale={textScale}
      data-high-contrast={highContrast}
      data-reduced-motion={staticBackground}
      data-dyslexia-font={dyslexiaFont}
      data-palette={palette}
      data-art-ready={artReady}
      data-scene-missing={sceneMissing}
      onPointerMove={onPointerMove}
      onPointerLeave={clearPointer}
      onPointerCancel={clearPointer}
    >
      <div className={styles.backdrop} ref={backdropRef} aria-hidden="true">
        <HeroNetwork
          quality={selectedQuality}
          reducedMotion={staticBackground}
          enabled={network}
          artBox={box}
          canvasRef={canvasRef}
          pointerRef={pointerRef}
        />
        <div className={styles.artStage} ref={stageRef}>
          {artReady && box.w > 0 && !sceneMissing && (
            <div
              className={styles.art}
              style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
            >
              <div className={styles.artMotion} ref={sceneRef}>
                <Image
                  className={styles.scene}
                  src="/images/inclusion-footer.webp"
                  alt=""
                  width={ART_W}
                  height={ART_H}
                  unoptimized
                  draggable={false}
                  onError={() => {
                    setSceneMissing(true);
                    if (process.env.NODE_ENV === "development") {
                      console.warn("The inclusion hero illustration is missing: /images/inclusion-footer.webp");
                    }
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <header className={styles.header}>
        <Link className={styles.brand} href={`/${locale}/sketch`} aria-label={resolvedBrand}>
          <Waypoints aria-hidden="true" />
          {resolvedBrand}
        </Link>
        <div className={styles.controls}>
          <WelcomeVoice locale={locale} />
          <button
            ref={comfortButtonRef}
            id="inclusion-comfort-trigger"
            className={styles.iconButton}
            type="button"
            aria-label={t("comfort.open")}
            aria-expanded={comfortOpen}
            aria-controls="inclusion-comfort-panel"
            onClick={() => {
              setMenuOpen(false);
              setComfortOpen((open) => !open);
            }}
          >
            <Type aria-hidden="true" />
          </button>
          <label className={styles.language}>
            <span className={styles.srOnly}>{t("language")}</span>
            <select
              aria-label={t("language")}
              value={locale}
              onChange={(event) => {
                router.push(`/${event.target.value}/sketch`);
              }}
            >
              {LOCALES.map((option) => (
                <option key={option} value={option}>
                  {t(`languages.${option}`)}
                </option>
              ))}
            </select>
          </label>
          <button
            ref={menuButtonRef}
            className={styles.iconButton}
            type="button"
            aria-label={menuOpen ? t("nav.close") : t("nav.open")}
            aria-expanded={menuOpen}
            aria-controls="inclusion-sections"
            onClick={() => {
              setComfortOpen(false);
              setMenuOpen((open) => !open);
            }}
          >
            {menuOpen ? <X aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="inclusion-sections"
            className={styles.menu}
            aria-label={t("nav.label")}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {resolvedSections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={() => setMenuOpen(false)}
              >
                {section.label}
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {comfortOpen && (
          <motion.aside
            id="inclusion-comfort-panel"
            className={styles.comfortPanel}
            role="region"
            aria-labelledby="inclusion-comfort-title"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <div className={styles.panelHeading}>
              <h2 id="inclusion-comfort-title">{t("comfort.open")}</h2>
              <button
                className={styles.iconButton}
                type="button"
                aria-label={t("comfort.close")}
                onClick={() => {
                  setComfortOpen(false);
                  comfortButtonRef.current?.focus();
                }}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <p className={styles.panelIntro}>{t("comfort.intro")}</p>

            <fieldset className={styles.controlGroup}>
              <legend>{t("comfort.textSize")}</legend>
              <div className={styles.sizeChoices}>
                {([
                  ["small", t("comfort.small"), <Minus key="small" aria-hidden="true" />],
                  ["regular", t("comfort.regular"), <Type key="regular" aria-hidden="true" />],
                  ["large", t("comfort.large"), <Plus key="large" aria-hidden="true" />],
                ] as const).map(([value, label, icon], index) => (
                  <button
                    key={value}
                    ref={index === 0 ? firstSettingRef : undefined}
                    type="button"
                    aria-pressed={textScale === value}
                    onClick={() => saveSettings({ textScale: value })}
                  >
                    {icon}
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className={styles.switches}>
              <button
                type="button"
                role="switch"
                aria-checked={highContrast}
                onClick={() => saveSettings({ highContrast: !highContrast })}
              >
                <span><Contrast aria-hidden="true" />{t("comfort.contrast")}</span>
                <span className={styles.switchTrack} aria-hidden="true" data-on={highContrast} />
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={reduceMotion}
                onClick={() => saveSettings({ reduceMotion: !reduceMotion })}
              >
                <span>{t("comfort.reducedMotion")}</span>
                <span className={styles.switchTrack} aria-hidden="true" data-on={reduceMotion} />
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={dyslexiaFont}
                onClick={() => saveSettings({ dyslexiaFont: !dyslexiaFont })}
              >
                <span>{t("comfort.dyslexia")}</span>
                <span className={styles.switchTrack} aria-hidden="true" data-on={dyslexiaFont} />
              </button>
            </div>

            <label className={styles.paletteChoice}>
              <span>{t("comfort.palette")}</span>
              <select
                value={palette}
                onChange={(event) => saveSettings({ palette: event.target.value as Palette })}
              >
                <option value="neutral">{t("comfort.neutral")}</option>
                <option value="protanopia">{t("comfort.protanopia")}</option>
                <option value="deuteranopia">{t("comfort.deuteranopia")}</option>
                <option value="tritanopia">{t("comfort.tritanopia")}</option>
              </select>
            </label>
          </motion.aside>
        )}
      </AnimatePresence>

      <div className={styles.content}>
        <div className={styles.copy}>
          <h1 className={styles.headline} aria-label={`${resolvedHeadline[0]} ${resolvedHeadline[1]}`}>
            {resolvedHeadline.map((line, lineIndex) => (
              <span className={styles.headlineLine} key={`${lineIndex}-${line}`}>
                {(line.match(/\S+\s*/g) ?? []).map((word, wordIndex) => (
                  <span
                    className={styles.headlineWord}
                    key={`${lineIndex}-${wordIndex}`}
                    style={{ animationDelay: staticBackground ? "0ms" : `${wordIndex * 75 + lineIndex * 180}ms` }}
                    aria-hidden="true"
                  >
                    {word}
                  </span>
                ))}
              </span>
            ))}
          </h1>

          <p id="format" className={styles.stats}>
            <span className={styles.srOnly}>
              {resolvedStats.map((stat) => `${stat.value} ${stat.label}`).join(", ")}.
            </span>
            <span aria-hidden="true">
              {resolvedStats.map((stat, index) => (
                <span key={`${stat.label}-${index}`}>
                  <span className={styles.statNumber} data-count={stat.value}>{stat.value}</span>{" "}
                  {stat.label}{index < resolvedStats.length - 1 ? ", " : "."}
                </span>
              ))}
            </span>
          </p>

          <p className={styles.blurb}>{resolvedBlurb}</p>

          <div className={styles.actions} id="actions">
            <a className={styles.primaryAction} href={resolvedPrimaryCta.href} aria-label={resolvedPrimaryCta.label}>
              {resolvedPrimaryCta.label}
            </a>
            <a className={styles.secondaryAction} href={resolvedSecondaryCta.href} aria-label={resolvedSecondaryCta.label}>
              {resolvedSecondaryCta.label}
            </a>
          </div>
        </div>

        <footer id="organizers" className={styles.organizers} aria-label={t("aria.organizations")}>
          <p>{t("organizersLabel")}</p>
          <ul>
            {resolvedOrganizers.map((organizer) => (
              <li key={organizer.logo}>
                <Image
                  src={organizer.logo}
                  alt={organizer.name}
                  width={180}
                  height={60}
                  unoptimized
                />
              </li>
            ))}
          </ul>
        </footer>
      </div>
    </main>
    </MotionConfig>
  );
}
