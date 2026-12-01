"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { treatments } from "@/content/spa";
import { useGsap } from "@/lib/useGsap";
import { useFitText } from "@/lib/useFitText";
import { MOTION } from "@/lib/motion";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import RippleSlides, { type RippleSlidesHandle } from "@/components/webgl/RippleSlides";
import { Drop } from "@/components/Preloader";
import s from "./Treatments.module.css";

const AUTO_MS = 7000;
const N = treatments.length;
const pad = (n: number) => String(n).padStart(2, "0");

export default function Treatments() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const slides = useRef<RippleSlidesHandle>(null);
  const wheel = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const timer = useRef<gsap.core.Tween | null>(null);
  const inView = useRef(false);
  const hovering = useRef(false);

  useFitText(title);

  const go = useCallback((next: number) => {
    const i = ((next % N) + N) % N;
    if (i === indexRef.current) return;
    const prev = indexRef.current;
    indexRef.current = i;
    setIndex(i);
    slides.current?.goTo(i);

    const el = root.current!;
    const reduce = prefersReducedMotion();
    // Title + description swap through masks
    const outEls = el.querySelectorAll(`[data-slide="${prev}"]`);
    const inEls = el.querySelectorAll(`[data-slide="${i}"]`);
    const dir = (i > prev && !(prev === 0 && i === N - 1)) || (prev === N - 1 && i === 0) ? 1 : -1;
    // Items fill their whole mask cell, so ±110% always clears the mask;
    // anything not current is hidden outright once it has left.
    gsap.to(outEls, {
      yPercent: -110 * dir,
      duration: reduce ? 0 : 0.7,
      ease: "power2.in",
      stagger: 0.04,
      overwrite: true,
      onComplete: () => {
        if (indexRef.current !== prev) gsap.set(outEls, { autoAlpha: 0 });
      },
    });
    gsap.fromTo(
      inEls,
      { yPercent: 110 * dir, autoAlpha: 1 },
      { yPercent: 0, duration: reduce ? 0 : 1.1, delay: reduce ? 0 : 0.45, stagger: 0.06, overwrite: true },
    );

    // Odometer digits
    el.querySelectorAll<HTMLElement>("[data-digit]").forEach((col, k) => {
      const digit = Number(pad(i + 1)[k]);
      gsap.to(col, { yPercent: -10 * digit, duration: reduce ? 0 : 1.1 });
    });

    // Rotate wheel so the active thumb sits at 9 o'clock (desktop only)
    if (wheel.current && getComputedStyle(wheel.current).display !== "none") {
      gsap.to(wheel.current, { "--turn": `${-i * (360 / N)}deg`, duration: reduce ? 0 : 1.4, ease: "calm" });
    }
  }, []);

  const restart = useCallback(() => {
    const run = () => {
      timer.current?.kill();
      if (!fill.current) return;
      gsap.set(fill.current, { scaleX: 0 });
      timer.current = gsap.to(fill.current, {
        scaleX: 1,
        duration: AUTO_MS / 1000,
        ease: "none",
        paused: !inView.current || hovering.current,
        onComplete: () => {
          go(indexRef.current + 1);
          run();
        },
      });
    };
    run();
  }, [go]);

  const manual = (i: number) => {
    go(i);
    restart();
  };

  useEffect(() => {
    restart();
    return () => {
      timer.current?.kill();
    };
  }, [restart]);

  useGsap(
    () => {
      const el = root.current!;
      // Initial positions for masked copy
      el.querySelectorAll<HTMLElement>("[data-slide]").forEach((n) => {
        const on = Number(n.dataset.slide) === indexRef.current;
        gsap.set(n, { yPercent: on ? 0 : 110, autoAlpha: on ? 1 : 0 });
      });
      el.querySelectorAll<HTMLElement>("[data-digit]").forEach((col, k) => {
        gsap.set(col, { yPercent: -10 * Number(pad(indexRef.current + 1)[k]) });
      });

      ScrollTrigger.create({
        trigger: el.querySelector(`.${s.stage}`),
        start: "top 85%",
        end: "bottom 15%",
        onToggle: (self) => {
          inView.current = self.isActive;
          if (self.isActive && !hovering.current) timer.current?.play();
          else timer.current?.pause();
        },
      });

      if (prefersReducedMotion()) return;
      const stage = el.querySelector(`.${s.stage}`)!;
      const arc = el.querySelector(`.${s.arc}`)!;
      const circle = el.querySelector(`.${s.circle}`)!;
      const mm = gsap.matchMedia();
      // Mouse/trackpad: the mega title drifts up and the arc grows with the scroll.
      mm.add(MOTION.scrollLinked, () => {
        gsap.fromTo(
          title.current,
          { yPercent: 35 },
          { yPercent: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 25%", scrub: true } },
        );
        gsap.from(arc, {
          scale: 0.6,
          ease: "none",
          scrollTrigger: { trigger: stage, start: "top bottom", end: "top 30%", scrub: true },
        });
        gsap.from(circle, {
          scale: 0.7,
          autoAlpha: 0,
          duration: 1.4,
          clearProps: "transform",
          scrollTrigger: { trigger: stage, start: "top 70%", once: true },
        });
      });
      // Touch: light opacity/transform entrances without rescaling the WebGL canvas or 40rem arc.
      mm.add(MOTION.entranceOnly, () => {
        gsap.from(title.current, {
          yPercent: 25,
          autoAlpha: 0,
          duration: 1,
          clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
        gsap.from(arc, {
          autoAlpha: 0,
          duration: 1,
          scrollTrigger: { trigger: stage, start: "top 90%", once: true },
        });
        gsap.from(circle, {
          autoAlpha: 0,
          duration: 1,
          scrollTrigger: { trigger: stage, start: "top 80%", once: true },
        });
      });
      // Wheel thumbs are display:none on mobile; only animate them on desktop.
      mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.from(el.querySelectorAll(`.${s.thumb}`), {
          scale: 0,
          duration: 1,
          stagger: 0.05,
          ease: "back.out(1.7)",
          clearProps: "transform",
          scrollTrigger: { trigger: stage, start: "top 60%", once: true },
        });
      });
      return () => mm.revert();
    },
    root,
  );

  const current = treatments[index];

  return (
    <section
      ref={root}
      className={s.section}
      id="treatments"
      data-bg="#cbd6c0"
      data-theme="light"
      aria-labelledby="treatments-title"
    >
      <Drop className={s.decor} />
      <div className={s.titleWrap}>
        <h2 ref={title} id="treatments-title" className={`${s.title} display`}>
          Our treatments
        </h2>
      </div>
      <ArrowDown className={s.arrow} aria-hidden="true" />

      <div className={s.stage}>
        <div className={s.arc} aria-hidden="true" />

        <div
          className={s.circleWrap}
          onPointerEnter={() => {
            hovering.current = true;
            timer.current?.pause();
          }}
          onPointerLeave={() => {
            hovering.current = false;
            if (inView.current) timer.current?.play();
          }}
        >
          <RippleSlides
            ref={slides}
            className={s.circle}
            images={treatments.map((t) => t.image)}
            alts={treatments.map((t) => t.imageAlt)}
          />
          <Link href={`/book?treatment=${current.slug}`} className={`${s.book} pill`}>
            Book this
          </Link>
        </div>

        <p className={`${s.counter} display`} aria-hidden="true">
          {[0, 1].map((k) => (
            <span key={k} className={s.digitMask}>
              <span className={s.digitCol} data-digit>
                {Array.from({ length: 10 }, (_, d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ))}
          <span className={`${s.total} ui`}>/{pad(N)}</span>
        </p>

        <div className={s.info} aria-live="polite">
          <div className={s.progress} aria-hidden="true">
            <span ref={fill} className={s.fill} />
          </div>
          <div className={s.nameMask}>
            {treatments.map((t, i) => (
              <h3
                key={t.slug}
                className={`${s.name} display`}
                data-slide={i}
                aria-hidden={i !== index}
              >
                {t.short ?? t.name}
              </h3>
            ))}
          </div>
          <div className={s.descMask}>
            {treatments.map((t, i) => (
              <p key={t.slug} className={`${s.desc} ui`} data-slide={i} aria-hidden={i !== index}>
                {t.description}
              </p>
            ))}
          </div>
          <div className={s.mobileNav}>
            <button type="button" onClick={() => manual(index - 1)} aria-label="Previous treatment">
              <ArrowLeft aria-hidden="true" />
            </button>
            <button type="button" onClick={() => manual(index + 1)} aria-label="Next treatment">
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>

        <div ref={wheel} className={s.wheel} style={{ "--turn": "0deg" } as React.CSSProperties}>
          {treatments.map((t, i) => (
            <button
              key={t.slug}
              type="button"
              className={`${s.thumb} ${i === index ? s.active : ""}`}
              style={{ "--a": `${180 + i * (360 / N)}deg` } as React.CSSProperties}
              onClick={() => manual(i)}
              aria-label={`Show ${t.name}`}
              aria-pressed={i === index}
            >
              <span className={s.thumbInner}>
                <Image src={t.image} alt="" fill sizes="120px" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
