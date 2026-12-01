"use client";

import { useEffect, useRef } from "react";
import { registerGsap, ScrollTrigger } from "@/lib/gsap";

const BASE_BG = "#f1efe4";

/**
 * Sections declare `data-bg` (a colour) and `data-theme` (light|dark).
 * As each one crosses the middle of the viewport the page field eases to
 * its colour, so section changes read as one continuous wash.
 *
 * `html` holds the base linen colour; only non-base colours get a fixed
 * overlay layer that crossfades via GPU-composited `opacity` (zero
 * main-thread repaints), and hides itself (`visibility: hidden`) when
 * inactive so idle layers cost no compositor memory.
 */
export default function Backdrop() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsap();
    const host = hostRef.current!;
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
        layer.style.cssText =
          `position:absolute;inset:0;background:${color};opacity:0;visibility:hidden;` +
          `transition:opacity .9s cubic-bezier(.24,1,.36,1);will-change:opacity`;
        layer.addEventListener("transitionend", (e) => {
          if (e.propertyName === "opacity" && layer!.style.opacity === "0") {
            layer!.style.visibility = "hidden";
          }
        });
        host.appendChild(layer);
        layers.set(color, layer);
      }
      return layer;
    };

    let current = "";
    const apply = (section: HTMLElement, instant = false) => {
      const bg = section.dataset.bg!;
      root.dataset.theme = section.dataset.theme ?? "light";
      if (bg === current) return;
      current = bg;
      layers.forEach((layer, color) => {
        if (instant) layer.style.transition = "none";
        if (color === bg) {
          layer.style.visibility = "visible";
          layer.style.opacity = "1";
        } else {
          layer.style.opacity = "0";
          if (instant) layer.style.visibility = "hidden";
        }
        if (instant) {
          requestAnimationFrame(() => {
            layer.style.transition = "opacity .9s cubic-bezier(.24,1,.36,1)";
          });
        }
      });
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
    };

    const setup = () => {
      const sections = [...document.querySelectorAll<HTMLElement>("[data-bg]")];
      sections.forEach((section) => {
        const bg = section.dataset.bg!;
        if (bg.toLowerCase() !== BASE_BG) layerFor(bg);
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
      if (start) apply(start, true);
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
      ref={hostRef}
      aria-hidden="true"
      // Oversized vertically so a phone's address bar sliding in or out
      // never uncovers an edge of the layer mid-scroll.
      style={{
        position: "fixed",
        inset: "-25vh 0",
        zIndex: -1,
        pointerEvents: "none",
        contain: "strict",
      }}
    />
  );
}
