"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";

let registered = false;

/** Registers plugins once and defines the site's signature ease. */
export function registerGsap() {
  if (registered || typeof window === "undefined") return gsap;
  gsap.registerPlugin(
    ScrollTrigger,
    SplitText,
    CustomEase,
    DrawSVGPlugin,
    MotionPathPlugin,
    Draggable,
    InertiaPlugin,
  );
  // Same curve as the reference's --my-ease: fast attack, long exhale.
  CustomEase.create("calm", "0.24,1,0.36,1");
  gsap.defaults({ ease: "calm", duration: 1.2 });
  registered = true;
  return gsap;
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, ScrollTrigger, SplitText, Draggable };
