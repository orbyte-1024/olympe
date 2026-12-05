"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { applyCtaFrame } from "@/lib/cta-anchor";

type Anchor = { position: [number, number, number]; width: number; height: number };

/** Projette le panneau du mur final : le bloc HTML suit le mur au pixel près, parallax compris. */
export function CtaProjector({ anchor }: { anchor: Anchor }) {
  const points = useMemo(
    () => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }),
    [],
  );

  useFrame(({ camera, size }) => {
    const [x, y, z] = anchor.position;
    points.left.set(x - anchor.width / 2, y, z).project(camera);
    points.right.set(x + anchor.width / 2, y, z).project(camera);

    const centerX = ((points.left.x + points.right.x) / 2 * 0.5 + 0.5) * size.width;
    const centerY = (-((points.left.y + points.right.y) / 2) * 0.5 + 0.5) * size.height;
    const pixelWidth = Math.abs((points.right.x - points.left.x) * 0.5 * size.width);
    const width = Math.min(Math.max(pixelWidth * 0.94, 288), 440, size.width - 32);
    const inFront = points.left.z < 1 && points.right.z < 1;
    const onScreen =
      centerX > -width / 2 && centerX < size.width + width / 2 && centerY > -60 && centerY < size.height + 60;

    applyCtaFrame({
      x: Math.min(Math.max(centerX, width / 2 + 16), size.width - width / 2 - 16),
      y: centerY,
      width,
      visible: inFront && onScreen,
    });
  });

  return null;
}
