"use client";

import { useEffect, useRef } from "react";
import { registerGsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Sections declare `data-bg` (a colour) and `data-theme` (light|dark).
 * As each one crosses the middle of the viewport the page field eases to
 * its colour, so section changes read as one continuous wash.
 *
 * The wash is a single fixed layer behind the content whose background
 * colour transitions. Changing it repaints only that one solid layer, never
 * the page's text and images (tweening body's background did, which
 * stuttered touch scrolling), and it costs one GPU layer rather than one
 * full-screen layer per colour.
 */
export default function Backdrop() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsap();
    const el = layer.current!;
    const root = document.documentElement;
    const triggers: ScrollTrigger[] = [];

    // Let the layer show through; the html element keeps linen underneath.
    const prevBodyBg = document.body.style.background;
    document.body.style.background = "transparent";

    let current = "";
    const apply = (section: HTMLElement) => {
      const bg = section.dataset.bg!;
      root.dataset.theme = section.dataset.theme ?? "light";
      if (bg === current) return;
      current = bg;
      el.style.backgroundColor = bg;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
    };

    const setup = () => {
      const sections = [...document.querySelectorAll<HTMLElement>("[data-bg]")];
      sections.forEach((section) => {
        triggers.push(
          ScrollTrigger.create({
            trigger: section,
            start: "top 55%",
            end: "bottom 55%",
            onEnter: () => apply(section),
            onEnterBack: () => apply(section),
          }),
        );
      });
      // Start on whichever section is under the middle of the screen, without a fade.
      const mid = window.innerHeight * 0.55;
      const start =
        sections.find((s) => {
          const r = s.getBoundingClientRect();
          return r.top <= mid && r.bottom > mid;
        }) ?? sections[0];
      if (start) {
        el.style.transition = "none";
        apply(start);
        requestAnimationFrame(() => (el.style.transition = ""));
      }
      ScrollTrigger.refresh();
    };
    // Wait a frame so pinned sections have created their spacers.
    const id = requestAnimationFrame(() => requestAnimationFrame(setup));
    return () => {
      cancelAnimationFrame(id);
      triggers.forEach((t) => t.kill());
      document.body.style.background = prevBodyBg;
    };
  }, []);

  return (
    <div
      ref={layer}
      aria-hidden="true"
      // Oversized vertically so a phone's address bar sliding in or out
      // never uncovers an edge of the layer mid-scroll.
      style={{
        position: "fixed",
        inset: "-25vh 0",
        zIndex: -1,
        pointerEvents: "none",
        backgroundColor: "#f1efe4",
        transition: "background-color .9s cubic-bezier(.24,1,.36,1)",
      }}
    />
  );
}
