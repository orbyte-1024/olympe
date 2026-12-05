import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CORRIDOR, type CorridorModule } from "@/config/corridor";

const W = CORRIDOR.moduleWidth;
const H = CORRIDOR.height;
const T = CORRIDOR.wallDepth;

type Vec3 = [number, number, number];

// Niveaux de gris uniquement : la base ne porte aucune couleur.
const TONE = {
  wall: "#e1e0dc",
  wallLight: "#eceae6",
  wallShade: "#d2d1cd",
  nicheSide: "#d8d7d3",
  nicheBack: "#c9c8c4",
  trim: "#f3f2ee",
  seam: "#b5b4af",
  plinth: "#c8c7c2",
  prop: "#bcbbb6",
  propLight: "#d5d4cf",
  propDark: "#a4a39e",
  metal: "#a8a7a2",
} as const;

type ShadeContext = { y: number; z: number; ny: number };

/** Occlusion cuite dans les couleurs : pieds de murs, fonds de niche et dessous s'assombrissent. */
function bakeArchitecture({ y, z, ny }: ShadeContext) {
  const yy = Math.min(Math.max(y, 0), H);
  const floor = 0.34 * Math.exp(-yy / 0.5);
  const ceiling = 0.22 * Math.exp(-(H - yy) / 0.55);
  const niche = z < -0.24 ? 0.9 : 1;
  const cavity = z < -0.5 ? 0.96 : 1;
  const underside = ny < -0.5 ? 0.92 : 1;
  return Math.max(0.48, (1 - floor - ceiling) * niche * cavity * underside);
}

/** Même principe, plus doux : un objet garde du détail sans se fondre dans le mur. */
function bakeProps({ y, ny }: ShadeContext) {
  const floor = 0.24 * Math.exp(-Math.max(y, 0) / 0.36);
  const underside = ny < -0.5 ? 0.9 : 1;
  return Math.max(0.55, (1 - floor) * underside);
}

function seeded(seed: number) {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Builder {
  private parts: THREE.BufferGeometry[] = [];

  constructor(private readonly shade: (context: ShadeContext) => number = () => 1) {}

  add(geometry: THREE.BufferGeometry, color: string) {
    const tint = new THREE.Color(color);
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      const factor = this.shade({
        y: position.getY(i),
        z: position.getZ(i),
        ny: normal ? normal.getY(i) : 0,
      });
      colors[i * 3] = tint.r * factor;
      colors[i * 3 + 1] = tint.g * factor;
      colors[i * 3 + 2] = tint.b * factor;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.parts.push(geometry);
    return this;
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.translate(x, y, z);
    return this.add(geometry, color);
  }

  build() {
    if (this.parts.length === 0) return null;
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((part) => part.dispose());
    this.parts = [];
    merged?.computeBoundingSphere();
    return merged;
  }
}

function mergePlanes(parts: THREE.BufferGeometry[]) {
  if (parts.length === 0) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  merged?.computeBoundingSphere();
  return merged;
}

function lathe(profile: readonly (readonly [number, number])[], x: number, y: number, z: number, scale = 1) {
  const points = profile.map(([px, py]) => new THREE.Vector2(px * scale, py * scale));
  const geometry = new THREE.LatheGeometry(points, 22);
  geometry.translate(x, y, z);
  return geometry;
}

const VASE_PROFILES = [
  [[0.001, 0], [0.16, 0], [0.22, 0.18], [0.14, 0.44], [0.11, 0.52], [0.14, 0.58]],
  [[0.001, 0], [0.2, 0], [0.24, 0.1], [0.13, 0.3], [0.1, 0.44], [0.13, 0.48]],
  [[0.001, 0], [0.11, 0], [0.18, 0.2], [0.15, 0.38], [0.17, 0.42]],
] as const;

type Opening = { width: number; from: number; to: number; depth: number };

function openingFor(kind: CorridorModule["kind"]): Opening | null {
  switch (kind) {
    case "library":
      return { width: 2.6, from: 0.5, to: 4.35, depth: 0.72 };
    case "statue":
      return { width: 2.2, from: 0, to: 4.15, depth: 0.85 };
    case "door":
      return { width: 1.65, from: 0, to: 3.45, depth: 0.42 };
    case "lightpanel":
      return { width: 2.7, from: 2.05, to: 4.25, depth: 0.24 };
    case "cta":
      return { width: 3.4, from: 1.25, to: 4.1, depth: 0.2 };
    default:
      return null;
  }
}

/** Mur de fond : panneaux autour de l'ouverture, niche vraiment creusée, révélations nettes. */
function recessedWall(builder: Builder, cx: number, opening: Opening | null) {
  const wallZ = -T / 2;
  if (!opening) {
    builder.box(W, H, T, cx, H / 2, wallZ, TONE.wall);
    return;
  }

  const { width, from, to, depth } = opening;
  const side = (W - width) / 2;
  builder.box(side, H, T, cx - width / 2 - side / 2, H / 2, wallZ, TONE.wall);
  builder.box(side, H, T, cx + width / 2 + side / 2, H / 2, wallZ, TONE.wall);
  if (from > 0) builder.box(width, from, T, cx, from / 2, wallZ, TONE.wall);
  if (to < H) builder.box(width, H - to, T, cx, to + (H - to) / 2, wallZ, TONE.wall);

  const inner = from > 0;
  // Doublure de la niche : parois, linteau, fond légèrement en retrait.
  builder.box(0.06, to - from, depth, cx - width / 2 + 0.03, (from + to) / 2, -depth / 2, TONE.nicheSide);
  builder.box(0.06, to - from, depth, cx + width / 2 - 0.03, (from + to) / 2, -depth / 2, TONE.nicheSide);
  builder.box(width, 0.06, depth, cx, to - 0.03, -depth / 2, TONE.nicheSide);
  if (inner) builder.box(width, 0.06, depth, cx, from + 0.03, -depth / 2, TONE.nicheSide);
  builder.box(width, to - from, 0.06, cx, (from + to) / 2, -depth - 0.03, TONE.nicheBack);
  builder.box(width - 0.22, to - from - 0.24, 0.02, cx, (from + to) / 2, -depth - 0.06, TONE.nicheSide);

  // Filet d'ombre au fond de la niche : l'épaisseur se lit même sans reflet.
  builder.box(width - 0.04, 0.02, 0.02, cx, from + 0.05, -depth + 0.04, TONE.seam);

  // Encadrement de pierre au nu du mur.
  const lip = 0.075;
  builder.box(width + lip * 2, lip, 0.07, cx, to + lip / 2, 0.005, TONE.trim);
  if (inner) builder.box(width + lip * 2, lip, 0.07, cx, from - lip / 2, 0.005, TONE.trim);
  builder.box(lip, to - from, 0.07, cx - width / 2 - lip / 2, (from + to) / 2, 0.005, TONE.trim);
  builder.box(lip, to - from, 0.07, cx + width / 2 + lip / 2, (from + to) / 2, 0.005, TONE.trim);

  // Appui légèrement saillant sous les niches (pas sous la porte).
  if (inner) builder.box(width + 0.26, 0.075, 0.22, cx, from - 0.035, 0.08, TONE.trim);
}

function pilaster(builder: Builder, x: number) {
  builder.box(0.44, H, 0.58, x, H / 2, 0.29, TONE.wallLight);
  builder.box(0.5, 0.2, 0.64, x, H - 0.1, 0.3, TONE.trim);
  builder.box(0.5, 0.12, 0.64, x, 0.06, 0.3, TONE.plinth);
  builder.box(0.03, H - 0.7, 0.6, x - 0.215, H / 2, 0.3, TONE.seam);
  builder.box(0.44, 0.02, 0.6, x, H - 0.22, 0.3, TONE.seam);
}

function books(builder: Builder, cx: number, random: () => number) {
  const boards = [1.02, 1.86, 2.7, 3.54, 4.32];
  for (const y of boards) {
    builder.box(2.44, 0.055, 0.64, cx, y, -0.42, TONE.trim);
    builder.box(2.44, 0.018, 0.66, cx, y - 0.04, -0.42, TONE.seam);
  }
  for (const x of [cx - 1.22, cx + 1.22]) {
    builder.box(0.045, 3.82, 0.66, x, 2.67, -0.42, TONE.wallShade);
  }

  const tones = ["#c4c4c1", "#d7d7d4", "#b6b6b3", "#e0e0dd", "#cdcdca", "#9f9f9c"];
  for (const shelfY of boards.slice(0, 4)) {
    let x = cx - 1.16;
    const limit = cx + 1.14;
    while (x < limit) {
      const width = 0.05 + random() * 0.075;
      if (random() > 0.88) {
        // Un livre posé à plat, pour casser le rythme des tranches.
        const stack = 1 + Math.floor(random() * 3);
        for (let s = 0; s < stack; s += 1) {
          builder.box(
            width * 2.1,
            0.035,
            0.22,
            Math.min(limit - 0.08, x + width),
            shelfY + 0.03 + s * 0.037,
            -0.56 + random() * 0.1,
            tones[Math.floor(random() * tones.length)] ?? TONE.prop,
          );
        }
        x += width * 2.1 + 0.03;
        continue;
      }
      const height = 0.2 + random() * 0.14;
      const depth = 0.17 + random() * 0.06;
      builder.box(
        width,
        height,
        depth,
        x + width / 2,
        shelfY + height / 2 + 0.03,
        -0.6 + random() * 0.1,
        tones[Math.floor(random() * tones.length)] ?? TONE.prop,
      );
      x += width + 0.006 + random() * 0.012;
    }
  }

  // Un vase et deux livres ouverts sur le dessus : la niche ne s'arrête pas aux rayonnages.
  builder.add(lathe(VASE_PROFILES[1], cx + 0.72, 4.38, -0.5, 0.9), TONE.propLight);
  builder.box(0.26, 0.05, 0.2, cx - 0.82, 4.39, -0.5, TONE.propLight);
}

function statue(builder: Builder, cx: number) {
  builder.box(1.34, 0.14, 0.94, cx, 0.07, -0.34, TONE.plinth);
  builder.box(0.84, 0.92, 0.74, cx, 0.6, -0.34, TONE.propLight);
  builder.box(0.94, 0.07, 0.82, cx, 1.09, -0.34, TONE.trim);
  builder.box(0.5, 0.2, 0.02, cx, 0.78, 0.04, TONE.propDark);

  const drape = lathe(
    [[0.001, 0], [0.3, 0], [0.26, 0.22], [0.17, 0.58], [0.2, 0.74], [0.13, 0.84]],
    cx,
    1.12,
    -0.32,
    1.1,
  );
  builder.add(drape, TONE.prop);
  const torso = new THREE.CylinderGeometry(0.15, 0.22, 0.5, 22);
  torso.translate(cx, 2.13, -0.32);
  builder.add(torso, TONE.prop);
  const shoulders = new THREE.SphereGeometry(0.25, 22, 14);
  shoulders.scale(1.32, 0.5, 0.74);
  shoulders.translate(cx, 2.38, -0.32);
  builder.add(shoulders, TONE.propLight);
  const head = new THREE.SphereGeometry(0.15, 24, 18);
  head.translate(cx, 2.6, -0.32);
  builder.add(head, TONE.propLight);
  const arm = new THREE.CylinderGeometry(0.05, 0.045, 0.46, 14);
  arm.rotateZ(-0.28);
  arm.translate(cx - 0.25, 2.1, -0.3);
  builder.add(arm, TONE.prop);
  const armTwo = new THREE.CylinderGeometry(0.05, 0.045, 0.42, 14);
  armTwo.rotateZ(0.46);
  armTwo.translate(cx + 0.23, 2.15, -0.3);
  builder.add(armTwo, TONE.propLight);

  const halo = new THREE.TorusGeometry(0.62, 0.018, 10, 56);
  halo.translate(cx, 2.5, -0.74);
  builder.add(halo, TONE.metal);
}

function frames(builder: Builder, cx: number) {
  const offsets = [-1.02, 1.02];
  offsets.forEach((offset, index) => {
    builder.box(1.3, 1.02, 0.075, cx + offset, 2.96, 0.037, TONE.trim);
    builder.box(1.16, 0.88, 0.02, cx + offset, 2.96, 0.08, TONE.wallShade);
    builder.box(0.34, 0.88, 0.01, cx + offset - 0.26, 2.96, 0.095, TONE.propLight);
    const disc = new THREE.CircleGeometry(0.19, 32);
    disc.translate(cx + offset + 0.28, 3.14, 0.096);
    builder.add(disc, index === 0 ? TONE.prop : TONE.propDark);
    builder.box(0.3, 0.5, 0.01, cx + offset + 0.28, 2.72, 0.095, TONE.propLight);
  });
  builder.box(2.5, 0.03, 0.06, cx, 1.95, 0.02, TONE.seam);
  builder.box(2.62, 0.05, 0.08, cx, 3.52, 0.03, TONE.trim);
}

function bench(builder: Builder, cx: number) {
  for (let i = 0; i < 4; i += 1) {
    builder.box(1.98, 0.05, 0.09, cx, 0.46, 0.62 + i * 0.125, TONE.prop);
  }
  builder.box(2.02, 0.045, 0.06, cx, 0.4, 0.9, TONE.wallShade);
  for (const x of [cx - 0.78, cx + 0.78]) {
    builder.box(0.075, 0.44, 0.46, x, 0.22, 0.86, TONE.propLight);
    builder.box(0.075, 0.02, 0.46, x, 0.44, 0.86, TONE.seam);
  }
  builder.box(1.98, 0.03, 0.04, cx, 0.19, 0.92, TONE.metal);
}

function doorLeaf(builder: Builder, cx: number) {
  builder.box(1.46, 3.15, 0.06, cx, 1.575, -0.32, TONE.wallLight);
  builder.box(0.9, 0.02, 0.07, cx, 2.22, -0.28, TONE.seam);
  builder.box(0.06, 1.42, 0.02, cx, 1.52, -0.28, TONE.seam);
  builder.box(0.48, 1.0, 0.02, cx - 0.28, 2.6, -0.285, TONE.propLight);
  builder.box(0.48, 1.0, 0.02, cx + 0.28, 2.6, -0.285, TONE.propLight);
  builder.box(0.48, 0.72, 0.02, cx - 0.28, 1.4, -0.285, TONE.propLight);
  builder.box(0.48, 0.72, 0.02, cx + 0.28, 1.4, -0.285, TONE.propLight);
  for (const x of [cx - 0.5, cx + 0.5]) {
    builder.box(0.1, 0.9, 0.03, x, 1.55, -0.285, TONE.seam);
  }

  // Béquille horizontale, facile à trouver à l'aveugle.
  const handle = new THREE.CylinderGeometry(0.026, 0.026, 0.2, 14);
  handle.rotateX(Math.PI / 2);
  handle.translate(cx + 0.52, 1.06, -0.2);
  builder.add(handle, TONE.metal);
  builder.box(0.07, 0.18, 0.04, cx + 0.52, 1.06, -0.30, TONE.metal);

  // Plaque tactile : neuf pastilles en relief près de la poignée.
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const dot = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10);
      dot.rotateX(Math.PI / 2);
      dot.translate(cx + 0.86, 1.32 - row * 0.07, -0.285);
      dot.translate(0, 0, column * 0.004);
      builder.add(dot, TONE.metal);
    }
  }

  // Seuil et imposte lumineuse au-dessus de la porte.
  builder.box(1.72, 0.03, 0.2, cx, 0.015, -0.05, TONE.metal);
  builder.box(1.5, 0.06, 0.06, cx, 3.32, -0.3, TONE.trim);

  // Signalétique murale : trois filets, pas de texte dans la 3D.
  builder.box(0.4, 0.3, 0.03, cx + 1.28, 2.15, 0.02, TONE.trim);
  for (let i = 0; i < 3; i += 1) {
    builder.box(i === 0 ? 0.24 : 0.18, 0.014, 0.01, cx + 1.28, 2.22 - i * 0.07, 0.04, TONE.seam);
  }
}

function shelves(builder: Builder, cx: number, random: () => number) {
  const levels = [1.7, 2.4, 3.1];
  levels.forEach((y, index) => {
    builder.box(2.7, 0.065, 0.42, cx, y, 0.21, TONE.trim);
    builder.box(2.7, 0.02, 0.44, cx, y - 0.04, 0.21, TONE.seam);
    for (const x of [cx - 1.24, cx + 0.2, cx + 1.24]) {
      builder.box(0.05, 0.2, 0.34, x, y - 0.13, 0.19, TONE.seam);
    }

    const profile = VASE_PROFILES[index % VASE_PROFILES.length] ?? VASE_PROFILES[0];
    const vase = lathe(profile, cx - 0.86 + index * 0.2, y + 0.035, 0.18, index === 1 ? 1.15 : 0.9);
    builder.add(vase, index === 1 ? TONE.prop : TONE.propLight);
    const small = lathe(VASE_PROFILES[2], cx + 0.7 - index * 0.14, y + 0.035, 0.16, 0.62);
    builder.add(small, TONE.propDark);

    // Un objet différent par étagère : bol, livres, cadre incliné.
    if (index === 0) {
      const bowl = new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      bowl.scale(1, 0.55, 1);
      bowl.translate(cx + 0.24, y + 0.04, 0.2);
      builder.add(bowl, TONE.propLight);
    } else if (index === 1) {
      for (let i = 0; i < 4; i += 1) {
        builder.box(
          0.26 - i * 0.014,
          0.035,
          0.19,
          cx + 0.18,
          y + 0.055 + i * 0.037,
          0.21,
          ["#c9c9c6", "#dcdcd9", "#b9b9b6"][i % 3] ?? TONE.prop,
        );
      }
    } else {
      builder.box(0.36, 0.46, 0.02, cx + 0.16, y + 0.27, 0.12, TONE.propLight);
      builder.box(0.28, 0.38, 0.01, cx + 0.16, y + 0.27, 0.135, TONE.propDark);
      builder.box(0.04, 0.5, 0.03, cx + 0.18, y + 0.29, 0.1, TONE.trim);
    }
    if (random() > 0.5) builder.box(0.05, 0.18, 0.05, cx - 0.18, y + 0.115, 0.18, TONE.propDark);
  });
}

function plant(builder: Builder, cx: number, z: number) {
  const pot = new THREE.CylinderGeometry(0.23, 0.17, 0.38, 20);
  pot.translate(cx, 0.19, z);
  builder.add(pot, TONE.propLight);
  const rim = new THREE.TorusGeometry(0.22, 0.018, 8, 24);
  rim.rotateX(Math.PI / 2);
  rim.translate(cx, 0.38, z);
  builder.add(rim, TONE.prop);
  const leaf = new THREE.BoxGeometry(0.035, 0.55, 0.16);
  for (let i = 0; i < 9; i += 1) {
    const rotation = (i / 9) * Math.PI * 2;
    const blade = leaf.clone();
    blade.rotateY(rotation);
    blade.rotateZ(0.24 + (i % 4) * 0.12);
    blade.translate(cx + Math.cos(rotation) * 0.1, 0.68 + (i % 3) * 0.09, z + Math.sin(rotation) * 0.1);
    builder.add(blade, i % 2 === 0 ? TONE.prop : TONE.propLight);
  }
  leaf.dispose();
}

function mirror(builder: Builder, cx: number) {
  const backing = new THREE.CircleGeometry(0.8, 48);
  backing.translate(cx, 2.98, 0.015);
  builder.add(backing, TONE.propDark);
  const ring = new THREE.TorusGeometry(0.8, 0.045, 12, 56);
  ring.translate(cx, 2.98, 0.07);
  builder.add(ring, TONE.wallLight);

  builder.box(1.34, 0.055, 0.38, cx, 1.04, 0.24, TONE.propLight);
  for (const x of [cx - 0.6, cx + 0.6]) {
    builder.box(0.045, 1.0, 0.34, x, 0.53, 0.24, TONE.prop);
  }
  builder.box(1.34, 0.03, 0.02, cx, 1.01, 0.43, TONE.seam);
  builder.add(lathe(VASE_PROFILES[1], cx - 0.32, 1.07, 0.2, 0.75), TONE.propDark);
  builder.box(0.3, 0.05, 0.2, cx + 0.34, 1.09, 0.22, TONE.prop);

  // Suspension : câble et petit globe lumineux.
  builder.box(0.012, 1.35, 0.012, cx + 0.95, 4.55, 0.4, TONE.seam);
}

function ctaWall(builder: Builder, cx: number) {
  builder.box(2.9, 2.3, 0.06, cx, 2.65, -0.13, TONE.wallLight);
  builder.box(2.7, 2.1, 0.03, cx, 2.65, -0.09, TONE.nicheBack);
  builder.box(0.05, 2.5, 0.05, cx - 1.6, 2.65, 0.03, TONE.trim);
  builder.box(0.05, 2.5, 0.05, cx + 1.6, 2.65, 0.03, TONE.trim);
  builder.box(3.3, 0.05, 0.05, cx, 1.35, 0.03, TONE.trim);
  builder.box(3.3, 0.05, 0.05, cx, 3.95, 0.03, TONE.trim);
}

export type CorridorBuild = {
  architecture: THREE.BufferGeometry | null;
  props: THREE.BufferGeometry | null;
  emissive: THREE.BufferGeometry | null;
  shadows: THREE.BufferGeometry | null;
  logoSlots: { position: Vec3; width: number; height: number }[];
  mirrorAnchors: Vec3[];
  cta: { position: Vec3; width: number; height: number } | null;
  length: number;
  centerX: number;
};

/** Construit tout le décor en quatre géométries fusionnées : murs, objets, luminaires, ombres. */
export function buildCorridor(modules: readonly CorridorModule[]): CorridorBuild {
  const random = seeded(20261203);
  const architecture = new Builder(bakeArchitecture);
  const props = new Builder(bakeProps);
  const emissive = new Builder();
  const shadowParts: THREE.BufferGeometry[] = [];
  const logoSlots: CorridorBuild["logoSlots"] = [];
  const mirrorAnchors: Vec3[] = [];
  let cta: CorridorBuild["cta"] = null;

  const shadowAt = (x: number, z: number, sx: number, sz: number) => {
    const plane = new THREE.PlaneGeometry(sx * 2, sz * 2);
    plane.rotateX(-Math.PI / 2);
    plane.translate(x, 0.014, z);
    shadowParts.push(plane);
  };

  const count = modules.length;
  const last = -(count - 1) * W;
  const halfLength = (count * W) / 2 + CORRIDOR.overscan * W;
  const centerX = last / 2;

  // Sol et plafond continus.
  architecture.box(halfLength * 2, 0.26, CORRIDOR.floorDepth, centerX, H + 0.13, CORRIDOR.floorDepth / 2, TONE.wallLight);
  architecture.box(halfLength * 2, 0.46, 0.18, centerX, H - 0.23, 0.09, TONE.trim);
  architecture.box(halfLength * 2, 0.06, 0.24, centerX, H - 0.47, 0.12, TONE.seam);

  // Gorge lumineuse au raccord plafond/mur.
  emissive.box(halfLength * 2, 0.035, 0.05, centerX, H - 0.05, 0.22, "#ffffff");

  // Deux bandes lumineuses dans le plafond, dans des profils clairs.
  for (const z of [1.15, 2.65]) {
    architecture.box(halfLength * 2, 0.06, 0.24, centerX, H + 0.005, z, TONE.trim);
    emissive.box(halfLength * 2, 0.045, 0.13, centerX, H - 0.025, z, "#ffffff");
  }

  // Lignes de joint du plafond et du sol.
  for (const z of [0.42, 3.45]) {
    architecture.box(halfLength * 2, 0.012, 0.03, centerX, H - 0.006, z, TONE.seam);
  }
  for (const z of [1.45, 4.3]) {
    architecture.box(halfLength * 2, 0.006, 0.03, centerX, 0.007, z, TONE.seam);
  }
  architecture.box(halfLength * 2, 0.03, 0.04, centerX, 0.026, 0.06, TONE.seam);

  modules.forEach((module, index) => {
    const cx = -index * W;
    const opening = openingFor(module.kind);
    recessedWall(architecture, cx, opening);

    // Plinthe et révélation basse, présentes sous chaque ouverture.
    if (module.kind !== "door") {
      architecture.box(W, 0.14, 0.05, cx, 0.07, 0.025, TONE.plinth);
      architecture.box(W, 0.028, 0.075, cx, 0.155, 0.035, TONE.trim);
    }
    architecture.box(0.014, H, 0.014, cx - W / 2, H / 2, 0.012, TONE.seam);

    // Bandes horizontales discrètes sur les pleins de mur.
    if (!opening || module.kind === "frames") {
      architecture.box(W - 0.1, 0.02, 0.02, cx, 1.44, 0.012, TONE.seam);
      architecture.box(W - 0.1, 0.02, 0.02, cx, 4.46, 0.012, TONE.seam);
    }

    // Applique de niche : petit projecteur au-dessus des ouvertures.
    if (opening && module.kind !== "cta" && module.kind !== "door") {
      architecture.box(0.2, 0.08, 0.16, cx, opening.to + 0.22, 0.12, TONE.trim);
      emissive.box(0.14, 0.025, 0.1, cx, opening.to + 0.17, 0.13, "#ffffff");
    }

    switch (module.kind) {
      case "library":
        books(architecture, cx, random);
        // Socle fermé sous les rayonnages : la bibliothèque repose sur le sol de la niche.
        architecture.box(2.44, 0.5, 0.62, cx, 0.75, -0.42, TONE.wallShade);
        architecture.box(1.06, 0.42, 0.02, cx - 0.6, 0.75, -0.1, TONE.wall);
        architecture.box(1.06, 0.42, 0.02, cx + 0.6, 0.75, -0.1, TONE.wall);
        architecture.box(0.1, 0.02, 0.03, cx - 0.2, 0.86, -0.08, TONE.metal);
        architecture.box(0.1, 0.02, 0.03, cx + 0.2, 0.86, -0.08, TONE.metal);
        break;
      case "frames":
        frames(architecture, cx);
        bench(props, cx);
        plant(props, cx + 1.55, 0.7);
        shadowAt(cx, 0.9, 1.1, 0.45);
        shadowAt(cx + 1.55, 0.72, 0.4, 0.4);
        break;
      case "statue":
        statue(props, cx);
        // Fond de niche au niveau du sol : le socle ne flotte pas.
        architecture.box(2.18, 0.02, 0.86, cx, 0.01, -0.44, TONE.wallShade);
        shadowAt(cx, -0.24, 0.7, 0.55);
        break;
      case "door":
        doorLeaf(architecture, cx);
        emissive.box(1.42, 0.045, 0.03, cx, 3.4, -0.25, "#ffffff");
        emissive.box(0.035, 2.2, 0.02, cx + 1.02, 1.8, -0.02, "#ffffff");
        break;
      case "shelves":
        shelves(props, cx, random);
        for (const y of [1.7, 2.4, 3.1]) {
          emissive.box(2.56, 0.012, 0.02, cx, y - 0.045, 0.42, "#ffffff");
        }
        break;
      case "lightpanel":
        // Panneau rétroéclairé divisé en six carreaux par des montants pleins.
        for (let row = 0; row < 2; row += 1) {
          for (let column = 0; column < 3; column += 1) {
            emissive.box(
              0.8,
              0.94,
              0.03,
              cx - 0.85 + column * 0.85,
              2.68 + row * 1.0,
              -0.19,
              "#ffffff",
            );
          }
        }
        for (let column = 0; column < 2; column += 1) {
          props.box(0.05, 2.1, 0.05, cx - 0.43 + column * 0.86, 3.17, -0.16, TONE.propDark);
        }
        props.box(2.7, 0.05, 0.05, cx, 3.17, -0.16, TONE.propDark);
        props.box(2.82, 2.22, 0.045, cx, 3.17, -0.3, TONE.plinth);
        break;
      case "mirror":
        mirror(architecture, cx);
        const pendant = new THREE.SphereGeometry(0.1, 16, 12);
        pendant.translate(cx + 0.95, 3.84, 0.4);
        emissive.add(pendant, "#ffffff");
        mirrorAnchors.push([cx, 2.98, 0.085]);
        plant(props, cx + 1.32, 0.62);
        shadowAt(cx, 0.3, 0.7, 0.4);
        shadowAt(cx + 1.32, 0.62, 0.42, 0.42);
        break;
      case "cta":
        ctaWall(architecture, cx);
        emissive.box(0.03, 2.14, 0.02, cx - 1.48, 2.65, 0.06, "#ffffff");
        emissive.box(0.03, 2.14, 0.02, cx + 1.48, 2.65, 0.06, "#ffffff");
        for (const offset of [-0.62, 0.62]) {
          architecture.box(1.16, 0.5, 0.05, cx + offset, 4.42, 0.035, TONE.trim);
          architecture.box(1.04, 0.4, 0.02, cx + offset, 4.42, 0.07, TONE.wallLight);
          logoSlots.push({ position: [cx + offset, 4.42, 0.09], width: 0.94, height: 0.34 });
        }
        cta = { position: [cx, 2.6, 0.14], width: CORRIDOR.ctaWidth, height: CORRIDOR.ctaHeight };
        shadowAt(cx, 0.35, 1.2, 0.5);
        break;
    }
  });

  // Prolongements et pilastres au premier plan.
  const overscanWidth = CORRIDOR.overscan * W;
  architecture.box(overscanWidth, H, T, W / 2 + overscanWidth / 2, H / 2, -T / 2, TONE.wall);
  architecture.box(overscanWidth, H, T, last - W / 2 - overscanWidth / 2, H / 2, -T / 2, TONE.wall);
  for (let i = -1; i < count; i += 1) {
    const x = -(i + 0.5) * W;
    pilaster(architecture, x);
    architecture.box(0.18, 0.28, 3.1, x, H - 0.14, 1.75, TONE.trim);
    shadowAt(x, 0.5, 0.42, 0.5);
  }

  // Ligne lumineuse continue en haut des murs, entre les pilastres.
  emissive.box(halfLength * 2, 0.03, 0.03, centerX, H - 0.2, 0.06, "#ffffff");

  return {
    architecture: architecture.build(),
    props: props.build(),
    emissive: emissive.build(),
    shadows: mergePlanes(shadowParts),
    logoSlots,
    mirrorAnchors,
    cta,
    length: halfLength * 2,
    centerX,
  };
}
