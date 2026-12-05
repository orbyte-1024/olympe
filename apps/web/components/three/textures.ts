import * as THREE from "three";

// Textures dessinées dans un canvas : aucun asset à télécharger, aucun CDN au runtime.
// Seuls des gris sont posés : le thème peut changer d'accent sans repeindre la scène.

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) & 0x7fffffff;
    return value / 0x7fffffff;
  };
}

/** Ombre de contact : un dégradé radial doux, posé au sol sous les objets. */
export function makeShadowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(0,0,0,0.5)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.24)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Dalles de pierre claire, joints fins, grain très léger. */
export function makeFloorTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const random = seeded(7411);
  context.fillStyle = "#dcdbd6";
  context.fillRect(0, 0, size, size);

  const tile = size / 2;
  const shades = ["#e0dfda", "#d9d8d3", "#deddd8", "#d6d5d0"];
  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < 2; column += 1) {
      context.fillStyle = shades[(row * 2 + column) % shades.length] ?? "#e6e6e6";
      context.fillRect(column * tile, row * tile, tile, tile);
    }
  }

  // Grain : quelques milliers de points, très peu contrastés.
  for (let i = 0; i < 2600; i += 1) {
    const tone = 188 + Math.floor(random() * 34);
    context.fillStyle = `rgba(${tone},${tone},${tone},${0.18 + random() * 0.24})`;
    context.fillRect(random() * size, random() * size, 1 + random() * 1.4, 1 + random() * 1.4);
  }

  context.strokeStyle = "#b9b8b3";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(tile, 0);
  context.lineTo(tile, size);
  context.moveTo(0, tile);
  context.lineTo(size, tile);
  context.stroke();

  context.strokeStyle = "#cfcec9";
  context.lineWidth = 1;
  context.strokeRect(0.5, 0.5, size - 1, size - 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** Rugosité du sol : des plaques polies et des zones plus mates, pour accrocher la lumière. */
export function makeFloorRoughness() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const random = seeded(9923);
  context.fillStyle = "#b8b8b8";
  context.fillRect(0, 0, size, size);

  for (let i = 0; i < 90; i += 1) {
    const radius = 8 + random() * 42;
    const gradient = context.createRadialGradient(
      random() * size,
      random() * size,
      0,
      random() * size,
      random() * size,
      radius,
    );
    const value = random() > 0.5 ? 255 : 150;
    gradient.addColorStop(0, `rgba(${value},${value},${value},0.32)`);
    gradient.addColorStop(1, `rgba(${value},${value},${value},0)`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
