"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Quality } from "@/lib/quality";

/**
 * Lumière blanche, murs clairs. Deux sources suivent la caméra pour que la niche traversée
 * reste lisible, sans multiplier les lumières par module.
 */
export function Lights({ quality }: { quality: Quality }) {
  const key = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  const wash = useRef<THREE.PointLight>(null);

  useFrame(({ camera }) => {
    key.current?.position.set(camera.position.x - 1.6, 4.35, 2.6);
    fill.current?.position.set(camera.position.x + 2.1, 3.5, 3.4);
    wash.current?.position.set(camera.position.x, 3.4, 1.15);
  });

  return (
    <>
      <ambientLight intensity={quality === "lite" ? 0.44 : 0.26} />
      <hemisphereLight args={["#ffffff", "#c6c5c0", quality === "lite" ? 0.72 : 0.48]} />
      <directionalLight position={[7, 9, 8]} intensity={quality === "lite" ? 1.2 : 1} color="#ffffff" />
      <directionalLight position={[-6, 4, 5]} intensity={0.22} color="#f7f7f5" />
      {quality !== "lite" && (
        <>
          <pointLight ref={key} intensity={9} distance={13} decay={2} color="#ffffff" />
          <pointLight ref={fill} intensity={4.5} distance={12} decay={2} color="#fbfbfa" />
          <pointLight ref={wash} intensity={3.5} distance={8} decay={2} color="#ffffff" />
        </>
      )}
    </>
  );
}
