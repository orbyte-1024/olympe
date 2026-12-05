"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { CORRIDOR } from "@/config/corridor";
import { detectQuality, lowerQuality, setQuality, type Quality } from "@/lib/quality";
import { CameraRig } from "./CameraRig";
import { Corridor } from "./Corridor";
import { Effects } from "./Effects";
import { Lights } from "./Lights";

const BACKGROUND = "#f1f1ef";

type Props = { count: number; onReady: () => void };

export default function Scene({ count, onReady }: Props) {
  const [quality, setLocalQuality] = useState<Quality>(() => detectQuality());
  const [running, setRunning] = useState(true);
  const ready = useRef(false);

  // L'interface lit le même niveau de qualité et peut alléger ses flous en mode lite.
  useEffect(() => {
    setQuality(quality);
    document.documentElement.dataset.quality = quality;
  }, [quality]);

  useEffect(() => {
    const sync = () => setRunning(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  return (
    <Canvas
      aria-hidden="true"
      style={{ pointerEvents: "none" }}
      frameloop={running ? "always" : "never"}
      fallback={null}
      dpr={quality === "high" ? [1, 1.6] : quality === "medium" ? [1, 1.25] : 1}
      camera={{
        position: [0, CORRIDOR.cameraHeight, CORRIDOR.cameraDistance],
        fov: CORRIDOR.fov,
        near: 0.1,
        far: 48,
      }}
      gl={{
        antialias: quality !== "lite",
        alpha: false,
        stencil: false,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1;
        gl.setClearColor(BACKGROUND);
        requestAnimationFrame(() => {
          if (ready.current) return;
          ready.current = true;
          onReady();
        });
      }}
    >
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 9, 34]} />

      <PerformanceMonitor
        ms={1800}
        iterations={6}
        threshold={0.62}
        flipflops={3}
        onDecline={() => setLocalQuality((current) => lowerQuality(current))}
      />

      <Lights quality={quality} />
      <Corridor quality={quality} />
      <CameraRig count={count} quality={quality} />

      {quality !== "lite" && (
        <Environment
          resolution={quality === "high" ? 64 : 32}
          frames={1}
          environmentIntensity={0.5}
        >
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#ffffff"
            position={[0, 6.4, 1.6]}
            scale={[16, 0.5, 1]}
            rotation-x={Math.PI / 2}
          />
          <Lightformer
            form="rect"
            intensity={0.85}
            color="#f7f7f5"
            position={[-6, 2.8, 4]}
            scale={[5, 4, 1]}
            rotation-y={Math.PI / 2}
          />
          <Lightformer
            form="rect"
            intensity={0.7}
            color="#fbfbfa"
            position={[6, 2.8, 4]}
            scale={[5, 4, 1]}
            rotation-y={-Math.PI / 2}
          />
          <Lightformer
            form="rect"
            intensity={0.5}
            color="#ededeb"
            position={[0, 2.6, -8]}
            scale={[8, 5, 1]}
          />
        </Environment>
      )}

      {quality === "high" && <Effects />}
    </Canvas>
  );
}
