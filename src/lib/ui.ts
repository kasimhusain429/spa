"use client";

/** Overlays that any component can open without shared React state. */
export type Overlay = "branches" | "story" | "menu";

const EVENT = "gds:overlay";

export function openOverlay(name: Overlay) {
  window.dispatchEvent(new CustomEvent<Overlay>(EVENT, { detail: name }));
}

export function onOverlay(fn: (name: Overlay) => void) {
  const handler = (e: Event) => fn((e as CustomEvent<Overlay>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
