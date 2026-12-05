"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { useDeferredDispose } from "@/lib/dispose";

/**
 * Bloom léger sur les seules bandes lumineuses, puis sortie tonemappée ACES.
 * Pas de dépendance de post-traitement : les passes de three suffisent.
 */
export function Effects() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const composer = useMemo(() => {
    const instance = new EffectComposer(gl);
    instance.addPass(new RenderPass(scene, camera));
    instance.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.5, 0.88));
    instance.addPass(new OutputPass());
    return instance;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, dpr, size.width, size.height]);

  useDeferredDispose(composer, (instance) => instance.dispose());

  // Priorité 1 : le rendu du canvas passe désormais par le compositeur.
  useFrame(() => composer.render(), 1);

  return null;
}
