"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Props = {
  url: string;
  name: string;
  width: number;
  height: number;
  position: [number, number, number];
};

/**
 * Les logos viennent de public/logos. La plaque garde les proportions du fichier ;
 * si un fichier manque, elle reste un carton clair — la scène ne casse pas.
 */
export function LogoPlane({ url, name, width, height, position }: Props) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const loaded = useRef<THREE.Texture | null>(null);

  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (next) => {
        if (!alive) {
          next.dispose();
          return;
        }
        next.colorSpace = THREE.SRGBColorSpace;
        next.minFilter = THREE.LinearMipmapLinearFilter;
        next.anisotropy = 4;
        const image = next.image as { width?: number; height?: number } | undefined;
        if (image?.width && image.height) setRatio(image.width / image.height);
        loaded.current = next;
        setTexture(next);
      },
      undefined,
      () => setTexture(null),
    );
    return () => {
      alive = false;
      loaded.current?.dispose();
      loaded.current = null;
    };
  }, [url]);

  const boxRatio = width / height;
  const fit = ratio ?? boxRatio;
  const planeWidth = fit > boxRatio ? width : height * fit;
  const planeHeight = fit > boxRatio ? width / fit : height;

  return (
    <group name={name} position={position}>
      <mesh>
        <planeGeometry args={[planeWidth, planeHeight]} />
        {texture ? (
          <meshBasicMaterial map={texture} transparent toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#f4f4f2" roughness={0.9} />
        )}
      </mesh>
    </group>
  );
}
