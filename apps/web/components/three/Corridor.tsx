"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { MeshReflectorMaterial } from "@react-three/drei";
import { CORRIDOR, MODULES, WALL_LOGOS } from "@/config/corridor";
import { useDeferredDispose } from "@/lib/dispose";
import type { Quality } from "@/lib/quality";
import { buildCorridor } from "./geometry";
import { LogoPlane } from "./LogoPlane";
import { CtaProjector } from "./CtaProjector";
import { makeFloorRoughness, makeFloorTexture, makeShadowTexture } from "./textures";

/**
 * Décor complet : géométries fusionnées, sol poli, ombres de contact cuites, miroir,
 * plaques de logos et ancre HTML du mur final.
 */
export function Corridor({ quality }: { quality: Quality }) {
  const assets = useMemo(() => {
    const built = buildCorridor(MODULES.filter((module) => module.enabled));
    const floor = makeFloorTexture();
    const roughness = makeFloorRoughness();
    const shadow = makeShadowTexture();

    // Une dalle tous les deux mètres environ, sur toute la longueur du couloir.
    floor?.repeat.set(built.length / 2.1, CORRIDOR.floorDepth / 2.1);
    roughness?.repeat.copy(floor?.repeat ?? new THREE.Vector2(1, 1));

    // Le sol s'assombrit au pied du mur : une occlusion douce, sans coût de rendu.
    const floorGeometry = new THREE.PlaneGeometry(built.length, CORRIDOR.floorDepth, 1, 36);
    const position = floorGeometry.getAttribute("position");
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      const worldZ = CORRIDOR.floorDepth / 2 - position.getY(i);
      const shade = 0.8 + 0.2 * Math.min(1, Math.max(0, worldZ / 1.7));
      colors[i * 3] = shade;
      colors[i * 3 + 1] = shade;
      colors[i * 3 + 2] = shade;
    }
    floorGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    return { built, floor, roughness, shadow, floorGeometry };
  }, []);

  useDeferredDispose(assets, (current) => {
    current.built.architecture?.dispose();
    current.built.props?.dispose();
    current.built.emissive?.dispose();
    current.built.shadows?.dispose();
    current.floor?.dispose();
    current.roughness?.dispose();
    current.shadow?.dispose();
    current.floorGeometry.dispose();
  });

  const { built } = assets;
  const reflective = quality === "high";

  return (
    <group>
      <mesh geometry={built.architecture ?? undefined}>
        <meshStandardMaterial
          vertexColors
          roughness={0.92}
          metalness={0}
          envMapIntensity={quality === "lite" ? 0.18 : 0.45}
        />
      </mesh>

      <mesh geometry={built.props ?? undefined}>
        <meshStandardMaterial
          vertexColors
          roughness={0.62}
          metalness={0.04}
          envMapIntensity={quality === "lite" ? 0.24 : 0.65}
        />
      </mesh>

      <mesh geometry={built.emissive ?? undefined}>
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={reflective ? 2.2 : 0.9}
          roughness={0.4}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={assets.floorGeometry}
        rotation-x={-Math.PI / 2}
        position={[built.centerX, 0.002, CORRIDOR.floorDepth / 2]}
      >
        {reflective ? (
          <MeshReflectorMaterial
            map={assets.floor ?? undefined}
            roughnessMap={assets.roughness ?? undefined}
            vertexColors
            resolution={256}
            blur={[200, 60]}
            mixBlur={1.2}
            mixStrength={0.3}
            mirror={0.4}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            color="#ffffff"
            metalness={0.12}
            roughness={0.55}
            envMapIntensity={0.5}
          />
        ) : (
          <meshStandardMaterial
            map={assets.floor ?? undefined}
            roughnessMap={assets.roughness ?? undefined}
            vertexColors
            roughness={quality === "medium" ? 0.38 : 0.46}
            metalness={0.06}
            envMapIntensity={quality === "medium" ? 0.55 : 0.24}
          />
        )}
      </mesh>

      {quality !== "lite" && built.shadows && assets.shadow && (
        <mesh geometry={built.shadows} renderOrder={1}>
          <meshBasicMaterial
            map={assets.shadow}
            transparent
            opacity={0.55}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {built.mirrorAnchors.map((anchor) => (
        <mesh key={anchor.join(":")} position={anchor}>
          <circleGeometry args={[0.76, 48]} />
          <meshStandardMaterial
            color="#f0eeeb"
            metalness={reflective ? 1 : 0.12}
            roughness={reflective ? 0.04 : 0.34}
            envMapIntensity={reflective ? 1.5 : 0.4}
          />
        </mesh>
      ))}

      {built.logoSlots.map((slot, index) => {
        const logo = WALL_LOGOS[index % WALL_LOGOS.length] ?? WALL_LOGOS[0];
        return (
          <LogoPlane
            key={slot.position.join(":")}
            url={logo.src}
            name={logo.name}
            width={slot.width}
            height={slot.height}
            position={slot.position}
          />
        );
      })}

      {built.cta && <CtaProjector anchor={built.cta} />}
    </group>
  );
}
