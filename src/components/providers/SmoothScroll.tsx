"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap, registerGsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { MOTION } from "@/lib/motion";

let lenisInstance: Lenis | null = null;
export const getLenis = () => lenisInstance;

/** Scrolls smoothly to a selector or element, falling back to native scroll. */
export function scrollToTarget(target: string | HTMLElement, offset = 0) {
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  // force: overlays stop Lenis while open, and menu links must still scroll.
  if (lenisInstance) lenisInstance.scrollTo(el, { offset, duration: 1.6, force: true });
  else el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/** Stops page scrolling behind an overlay, with or without Lenis. */
export function lockScroll() {
  if (lenisInstance) lenisInstance.stop();
  else document.documentElement.style.overflow = "hidden";
}
export function unlockScroll() {
  if (lenisInstance) lenisInstance.start();
  document.documentElement.style.removeProperty("overflow");
}

/**
 * Lenis smooths mouse-wheel and trackpad scrolling only.
 *
 * On touch screens it is not created at all. Lenis registers non-passive
 * touchstart/touchmove/touchend listeners on the page root even when it
 * leaves touch scrolling native, and a non-passive touch listener makes the
 * browser wait for the main thread before every scroll frame. On a phone any
 * busy frame (an entrance animation, video decoding) then shows up as the
 * whole page stuttering. Desktop DevTools emulation hides this because the
 * desktop CPU is never busy enough to delay a frame.
 */
export default function SmoothScroll() {
  useEffect(() => {
    registerGsap();
    // Ignore address-bar show/hide resizes on touch devices (no refresh jumps).
    ScrollTrigger.config({ ignoreMobileResize: true });

    let tick: ((time: number) => void) | null = null;
    const enable = () => {
      if (lenisInstance) return;
      const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9, autoRaf: false });
      lenisInstance = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    };
    const disable = () => {
      if (!lenisInstance) return;
      if (tick) gsap.ticker.remove(tick);
      lenisInstance.destroy();
      lenisInstance = null;
      tick = null;
    };

    // Mouse/trackpad with motion allowed. Re-checked if the input changes
    // (e.g. a tablet docked to a keyboard and trackpad).
    const mq = window.matchMedia(MOTION.scrollLinked);
    const sync = () => {
      if (mq.matches) enable();
      else disable();
      ScrollTrigger.refresh();
    };
    if (mq.matches) enable();
    mq.addEventListener("change", sync);

    // In-page anchors go through Lenis (when present) so pinned sections stay in sync.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"], a[href^="/#"]');
      if (!a) return;
      const hash = a.getAttribute("href")!.replace(/^\//, "");
      if (hash.length < 2 || window.location.pathname !== "/") return;
      const el = document.querySelector<HTMLElement>(hash);
      if (!el) return;
      e.preventDefault();
      scrollToTarget(el);
      history.replaceState(null, "", hash);
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      mq.removeEventListener("change", sync);
      disable();
    };
  }, []);

  return null;
}
