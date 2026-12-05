"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CORRIDOR } from "@/config/corridor";
import { getProgress } from "@/lib/scroll-store";
import { reducedMotionRequested } from "@/lib/preferences";
import type { Quality } from "@/lib/quality";

type Props = { count: number; quality: Quality };

/**
 * La caméra ne s'incline jamais : rotation nulle, glissement en X le long du couloir.
 * Le parallax est un déplacement de position de quelques centimètres, jamais une rotation.
 */
export function CameraRig({ count, quality }: Props) {
  const size = useThree((state) => state.size);
  const pointer = useRef({ x: 0, y: 0 });
  const distance = useRef(CORRIDOR.cameraDistance);

  useEffect(() => {
    if (quality === "lite" || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => {
      pointer.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: -((event.clientY / window.innerHeight) * 2 - 1),
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [quality]);

  useFrame(({ camera }, delta) => {
    const reduce = reducedMotionRequested();
    const parallax = quality === "high" && !reduce;
    const targetDistance = size.width < 780 ? CORRIDOR.cameraDistanceNarrow : CORRIDOR.cameraDistance;
    const smoothing = reduce ? 1 : 1 - Math.exp(-4.5 * Math.min(delta, 0.1));
    distance.current += (targetDistance - distance.current) * (reduce ? 1 : 0.08);

    const targetX = -getProgress() * Math.max(0, count - 1) * CORRIDOR.moduleWidth;
    const px = parallax ? pointer.current.x * 0.07 : 0;
    const py = parallax ? pointer.current.y * 0.035 : 0;

    camera.position.x += (targetX + px - camera.position.x) * smoothing;
    camera.position.y += (CORRIDOR.cameraHeight + py - camera.position.y) * smoothing;
    camera.position.z += (distance.current - camera.position.z) * smoothing;
    camera.rotation.set(0, 0, 0);
  });

  return null;
}
