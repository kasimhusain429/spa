"use client";

import { useEffect } from "react";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Sections declare `data-bg` (a colour) and `data-theme` (light|dark).
 * As each one crosses the middle of the viewport the page field eases to
 * its colour, so section changes read as one continuous wash.
 */
export default function Backdrop() {
  useEffect(() => {
    registerGsap();
    const triggers: ScrollTrigger[] = [];
    const root = document.documentElement;

    const apply = (el: HTMLElement) => {
      const bg = el.dataset.bg!;
      gsap.to(document.body, { backgroundColor: bg, duration: 0.9, ease: "power2.out", overwrite: true });
      root.dataset.theme = el.dataset.theme ?? "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
    };

    const setup = () => {
      document.querySelectorAll<HTMLElement>("[data-bg]").forEach((el) => {
        triggers.push(
          ScrollTrigger.create({
            trigger: el,
            start: "top 55%",
            end: "bottom 55%",
            onEnter: () => apply(el),
            onEnterBack: () => apply(el),
          }),
        );
      });
      const first = document.querySelector<HTMLElement>("[data-bg]");
      if (first && window.scrollY < 10) {
        document.body.style.backgroundColor = first.dataset.bg!;
        root.dataset.theme = first.dataset.theme ?? "light";
      }
      ScrollTrigger.refresh();
    };
    // Wait a frame so pinned sections have created their spacers.
    const id = requestAnimationFrame(() => requestAnimationFrame(setup));
    return () => {
      cancelAnimationFrame(id);
      triggers.forEach((t) => t.kill());
    };
  }, []);
  return null;
}
