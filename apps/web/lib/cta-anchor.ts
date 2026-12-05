"use client";

// Le CTA du mur final est du vrai HTML. La scène projette l'ancre 3D vers l'écran et
// écrit directement le transform de cet élément : un seul rendu React, aucune boucle en plus.
type CtaFrame = { x: number; y: number; width: number; visible: boolean };

let target: HTMLElement | null = null;

function reset(element: HTMLElement) {
  element.style.transform = "";
  element.style.width = "";
  element.style.visibility = "";
  element.style.opacity = "";
}

/** Enregistre le bloc ancré. Le passer à null (mobile, WebGL absent) rend sa place dans le flux. */
export function registerCtaTarget(element: HTMLElement | null) {
  if (target && target !== element) reset(target);
  target = element;
}

export function applyCtaFrame({ x, y, width, visible }: CtaFrame) {
  if (!target) return;
  target.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
  target.style.width = `${Math.round(width)}px`;
  target.style.visibility = visible ? "visible" : "hidden";
  target.style.opacity = visible ? "1" : "0";
}
