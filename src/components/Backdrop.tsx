"use client";

import { useEffect, useRef } from "react";
import { registerGsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Sections declare `data-bg` (a colour) and `data-theme` (light|dark).
 * As each one crosses the middle of the viewport the page field eases to
 * its colour, so section changes read as one continuous wash.
 *
 * The wash is a stack of fixed, full-screen colour layers that crossfade by
 * opacity. Opacity is composited on the GPU, so changing colour mid-scroll
 * costs no repaint (tweening body's background-color repainted the whole
 * page for most of a second, which stuttered touch scrolling).
 */
export default function Backdrop() {
  const stack = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsap();
    const host = stack.current!;
    const root = document.documentElement;
    const triggers: ScrollTrigger[] = [];
    const layers = new Map<string, HTMLDivElement>();

    // Let the layers show through; the html element keeps linen underneath.
    const prevBodyBg = document.body.style.background;
    document.body.style.background = "transparent";

    const layerFor = (color: string) => {
      let layer = layers.get(color);
      if (!layer) {
        layer = document.createElement("div");
        layer.style.cssText = `position:absolute;inset:0;background:${color};opacity:0;transition:opacity .9s cubic-bezier(.24,1,.36,1)`;
        host.appendChild(layer);
        layers.set(color, layer);
      }
      return layer;
    };

    let current = "";
    const apply = (el: HTMLElement) => {
      const bg = el.dataset.bg!;
      root.dataset.theme = el.dataset.theme ?? "light";
      if (bg === current) return;
      current = bg;
      layers.forEach((layer, color) => (layer.style.opacity = color === bg ? "1" : "0"));
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
    };

    const setup = () => {
      const sections = [...document.querySelectorAll<HTMLElement>("[data-bg]")];
      sections.forEach((el) => {
        layerFor(el.dataset.bg!);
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
      // Start on whichever section is under the middle of the screen.
      const mid = window.innerHeight * 0.55;
      const start =
        sections.find((el) => {
          const r = el.getBoundingClientRect();
          return r.top <= mid && r.bottom > mid;
        }) ?? sections[0];
      if (start) {
        const layer = layerFor(start.dataset.bg!);
        layer.style.transition = "none";
        apply(start);
        requestAnimationFrame(() => (layer.style.transition = "opacity .9s cubic-bezier(.24,1,.36,1)"));
      }
      ScrollTrigger.refresh();
    };
    // Wait a frame so pinned sections have created their spacers.
    const id = requestAnimationFrame(() => requestAnimationFrame(setup));
    return () => {
      cancelAnimationFrame(id);
      triggers.forEach((t) => t.kill());
      layers.forEach((l) => l.remove());
      document.body.style.background = prevBodyBg;
    };
  }, []);

  return (
    <div
      ref={stack}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}
    />
  );
}
