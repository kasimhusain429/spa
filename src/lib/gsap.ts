"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

let registered = false;

/** Registers plugins once and defines the site's signature ease. */
export function registerGsap() {
  if (registered || typeof window === "undefined") return gsap;
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, DrawSVGPlugin, MotionPathPlugin);
  // Same curve as the reference's --my-ease: fast attack, long exhale.
  CustomEase.create("calm", "0.24,1,0.36,1");
  gsap.defaults({ ease: "calm", duration: 1.2 });
  registered = true;
  return gsap;
}

/**
 * Draggable + Inertia, loaded on demand for mouse/trackpad only.
 *
 * Registering Draggable installs a non-passive `touchmove` listener on
 * `window` (a Safari workaround inside the plugin). On a phone that one
 * listener forces the browser to wait for JavaScript before every scroll
 * frame, so it must never be loaded on touch devices.
 */
export async function loadDraggable() {
  const [{ Draggable }, { InertiaPlugin }] = await Promise.all([
    import("gsap/Draggable"),
    import("gsap/InertiaPlugin"),
  ]);
  gsap.registerPlugin(Draggable, InertiaPlugin);
  return Draggable;
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, ScrollTrigger, SplitText };
