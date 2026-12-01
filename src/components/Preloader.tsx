"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gsap, registerGsap, prefersReducedMotion } from "@/lib/gsap";
import { intro } from "@/lib/intro";
import { getLenis } from "@/components/providers/SmoothScroll";
import s from "./Preloader.module.css";

const GATE_KEY = "gds-gate";

export function Drop({ className }: { className?: string }) {
  // One gradient per drop: a shared id breaks every drop once the first
  // copy sits inside a display:none element (as it does on phones).
  const gradient = `drop-shine-${useId().replace(/:/g, "")}`;
  return (
    <svg className={className} viewBox="0 0 40 52" aria-hidden="true">
      <defs>
        <radialGradient id={gradient} cx="38%" cy="62%" r="60%">
          <stop offset="0" stopColor="#f3dc93" />
          <stop offset="0.55" stopColor="#c49a3a" />
          <stop offset="1" stopColor="#8d6a20" />
        </radialGradient>
      </defs>
      <path d="M20 1C20 1 4 22 4 33.5 4 43 11.2 51 20 51s16-8 16-17.5C36 22 20 1 20 1Z" fill={`url(#${gradient})`} />
      <ellipse cx="14" cy="34" rx="3.2" ry="5.5" fill="#fff7dc" opacity="0.55" />
    </svg>
  );
}

function waitForVideo(timeout: number) {
  return new Promise<void>((resolve) => {
    const v = document.querySelector<HTMLVideoElement>("[data-hero-media] video");
    if (!v || v.readyState >= 3) return resolve();
    const done = () => resolve();
    v.addEventListener("canplay", done, { once: true });
    setTimeout(done, timeout);
  });
}

function waitForImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = src;
  });
}

export default function Preloader() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const loading = useRef<HTMLParagraphElement>(null);
  const gate = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLDivElement>(null);
  const iris = useRef<SVGCircleElement>(null);
  const rings = useRef<SVGGElement>(null);
  const desc = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    registerGsap();
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.documentElement.classList.add("is-loading");
    getLenis()?.stop();

    const reduce = prefersReducedMotion();
    const canGate =
      !reduce &&
      window.matchMedia("(min-width: 900px) and (pointer: fine)").matches &&
      sessionStorage.getItem(GATE_KEY) !== "1";

    const progress = { shown: 0, target: 0 };
    const tasks = [
      document.fonts.ready.then(() => undefined),
      waitForVideo(5000),
      waitForImage("/media/video/ritual-poster.jpg"),
      new Promise<void>((r) => setTimeout(r, reduce ? 200 : 1400)),
    ];
    let finished = 0;
    tasks.forEach((t) =>
      t.then(() => {
        finished += 1;
        progress.target = finished / tasks.length;
      }),
    );

    const tl = gsap.timeline();
    tl.fromTo(
      [loading.current, desc.current],
      { autoAlpha: 0, y: 24 },
      { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.1 },
    );

    let ready = false;
    const tick = () => {
      progress.shown += (progress.target - progress.shown) * 0.08;
      if (progress.target === 1 && progress.shown > 0.995) progress.shown = 1;
      if (count.current) count.current.textContent = `${Math.round(progress.shown * 100)}%`;
      if (progress.shown === 1 && !ready) {
        ready = true;
        gsap.delayedCall(0.25, canGate ? showGate : () => open(window.innerWidth / 2, window.innerHeight / 2));
      }
    };
    gsap.ticker.add(tick);

    let quickX: gsap.QuickToFunc | null = null;
    let quickY: gsap.QuickToFunc | null = null;
    const onMove = (e: PointerEvent) => {
      quickX?.(e.clientX);
      quickY?.(e.clientY);
    };

    function showGate() {
      const g = gate.current!;
      const d = drop.current!;
      gsap.set(d, { x: window.innerWidth * 0.68, y: window.innerHeight * 0.6, xPercent: -50, yPercent: -60, autoAlpha: 1 });
      quickX = gsap.quickTo(d, "x", { duration: 0.6, ease: "power3" });
      quickY = gsap.quickTo(d, "y", { duration: 0.6, ease: "power3" });
      window.addEventListener("pointermove", onMove);
      gsap
        .timeline()
        .to(loading.current, { autoAlpha: 0, y: -40, duration: 0.5, ease: "power2.in" })
        .set(g, { autoAlpha: 1 })
        .from(g.querySelectorAll("[data-line]"), { yPercent: 110, duration: 1, stagger: 0.08 })
        .from(d, { scale: 0, duration: 0.8, ease: "back.out(2)" }, "<0.2");
      g.focus({ preventScroll: true });
    }

    let opened = false;
    function release(e?: { clientX: number; clientY: number }) {
      if (opened) return;
      opened = true;
      window.removeEventListener("pointermove", onMove);
      const d = drop.current!;
      const x = e?.clientX ?? (gsap.getProperty(d, "x") as number);
      const y0 = e?.clientY ?? (gsap.getProperty(d, "y") as number);
      const fall = Math.min(window.innerHeight * 0.18, window.innerHeight - y0 - 40);
      const y = y0 + Math.max(fall, 0);
      sessionStorage.setItem(GATE_KEY, "1");
      gsap
        .timeline()
        .to(gate.current!.querySelectorAll("[data-line]"), { yPercent: -110, duration: 0.6, stagger: 0.04, ease: "power2.in" })
        .to(d, { x, y, scaleY: 1.15, scaleX: 0.9, duration: 0.45, ease: "power2.in" }, 0)
        .to(d, { scale: 0, duration: 0.25, ease: "power2.in" })
        .add(() => open(x, y + 6));
    }

    function open(cx: number, cy: number) {
      gsap.ticker.remove(tick);
      const c = iris.current!;
      const R = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy)) + 40;
      c.setAttribute("cx", String(cx));
      c.setAttribute("cy", String(cy));
      const ringEls = rings.current!.querySelectorAll("circle");
      ringEls.forEach((r) => {
        r.setAttribute("cx", String(cx));
        r.setAttribute("cy", String(cy));
      });
      const done = () => {
        document.documentElement.classList.remove("is-loading");
        getLenis()?.start();
        setGone(true);
      };
      if (reduce) {
        intro.finish();
        gsap.to(root.current, { autoAlpha: 0, duration: 0.4, onComplete: done });
        return;
      }
      gsap
        .timeline({ onComplete: done })
        .to([loading.current, desc.current], { autoAlpha: 0, duration: 0.4 }, 0)
        .fromTo(ringEls, { attr: { r: 0 }, opacity: 0.9 }, { attr: { r: 160 }, opacity: 0, duration: 1.1, stagger: 0.14, ease: "power2.out" }, 0)
        .to(c, { attr: { r: R }, duration: 1.5, ease: "power3.inOut" }, 0.15)
        .add(() => intro.finish(), 0.55);
    }

    const onKey = (e: KeyboardEvent) => {
      if (gate.current && Number(gsap.getProperty(gate.current, "opacity")) > 0 && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        release();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (gate.current && Number(gsap.getProperty(gate.current, "opacity")) > 0) release(e);
    };
    window.addEventListener("keydown", onKey);
    root.current!.addEventListener("click", onClick);
    const rootEl = root.current!;

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey);
      rootEl.removeEventListener("click", onClick);
      tl.revert();
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={root} className={s.root} role="status" aria-live="polite">
      <svg className={s.veil} aria-hidden="true">
        <defs>
          <mask id="preloader-mask">
            <rect width="100%" height="100%" fill="#fff" />
            <circle ref={iris} cx="50%" cy="50%" r="0" fill="#000" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="var(--sage)" mask="url(#preloader-mask)" />
        <g ref={rings} fill="none" stroke="var(--brass)" strokeWidth="1.5">
          <circle r="0" />
          <circle r="0" />
          <circle r="0" />
        </g>
      </svg>

      <p ref={loading} className={`${s.title} display`}>
        Loading <span ref={count}>0%</span>
      </p>

      <div ref={gate} className={s.gate} tabIndex={-1} aria-label="Press Enter or click to enter the site">
        <p className={`${s.gateTitle} display`}>
          <span className={s.mask}><span data-line>Let a drop</span></span>
          <span className={s.mask}><span data-line>fall to</span></span>
          <span className={s.mask}><span data-line>enter</span></span>
        </p>
        <p className={`${s.hint} ui`}>
          <span className={s.mask}><span data-line>Click anywhere</span></span>
        </p>
      </div>

      <div ref={drop} className={s.drop} aria-hidden="true">
        <Drop />
      </div>

      <p ref={desc} className={`${s.desc} ui`}>
        You&apos;ve arrived at Green Day Spa. Slow down, your time starts here.
      </p>
    </div>
  );
}
