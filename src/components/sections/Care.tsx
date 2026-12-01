"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { testimonials } from "@/content/spa";
import { useGsap } from "@/lib/useGsap";
import { gsap, SplitText, prefersReducedMotion } from "@/lib/gsap";
import { MOTION } from "@/lib/motion";
import s from "./Care.module.css";

// Photos lead; pebbles are quiet sage stones that peek out behind them.
const photos = [
  { cls: "p1", src: "/media/photos/room-swans.jpg", alt: "Twin treatment beds dressed with towel swans and rose petals", speed: 1 },
  { cls: "p2", src: "/media/photos/hammam.jpg", alt: "The hammam table with bowls of scrub", speed: 1.3 },
  { cls: "p3", src: "/media/photos/corridor-candles.jpg", alt: "Candle-lit corridor leading to the treatment rooms", speed: 0.85 },
  { cls: "p4", src: "/media/photos/hands-glide.jpg", alt: "A therapist's long strokes along a guest's leg", speed: 1.15 },
];
const pebbles = [
  { cls: "s1", speed: 1.45 },
  { cls: "s2", speed: 0.9 },
  { cls: "s3", speed: 1.2 },
  { cls: "s4", speed: 1.05 },
];

const T = testimonials.length;
const CURSOR = "Next story".split("");

export default function Care() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const busy = useRef(false);

  const show = useCallback((next: number) => {
    if (busy.current) return;
    const i = ((next % T) + T) % T;
    const el = root.current!;
    const quote = el.querySelector<HTMLElement>(`.${s.quote}`)!;
    const reduce = prefersReducedMotion();
    busy.current = true;
    const outSplit = SplitText.create(quote, { type: "lines", mask: "lines" });
    gsap.to(outSplit.lines, {
      yPercent: -105,
      duration: reduce ? 0 : 0.55,
      stagger: 0.05,
      ease: "power2.in",
      onComplete: () => {
        outSplit.revert();
        activeRef.current = i;
        setActive(i);
        requestAnimationFrame(() => {
          const inSplit = SplitText.create(quote, { type: "lines", mask: "lines" });
          gsap.from(inSplit.lines, {
            yPercent: 105,
            duration: reduce ? 0 : 1,
            stagger: 0.07,
            onComplete: () => {
              inSplit.revert();
              busy.current = false;
            },
          });
        });
      },
    });
  }, []);

  useGsap(
    () => {
      const el = root.current!;
      const reduce = prefersReducedMotion();
      const mm = gsap.matchMedia();

      if (!reduce) {
        // Discs rise from below and settle under the headline. They only ever
        // travel upward into place, so they never pass over the words.
        const pileEl = el.querySelector(`.${s.pile}`);
        const discs = gsap.utils.toArray<HTMLElement>(`.${s.disc}`, el);
        // Mouse/trackpad: each disc rises with the scroll at its own speed.
        mm.add(MOTION.scrollLinked, () => {
          discs.forEach((d) => {
            const speed = Number(d.dataset.speed);
            gsap.fromTo(
              d,
              { y: `${28 * speed}vh`, scale: 0.86, rotate: -18 * (speed - 1) },
              {
                y: 0,
                scale: 1,
                rotate: 0,
                ease: "none",
                scrollTrigger: { trigger: pileEl, start: "top bottom", end: "top 40%", scrub: 1 },
              },
            );
          });
        });
        // Touch: the pile rises once, staggered by speed, then stays still.
        mm.add(MOTION.entranceOnly, () => {
          const visibleDiscs = discs.filter((d) => getComputedStyle(d).display !== "none");
          gsap.from(visibleDiscs, {
            y: (i: number) => `${6 * Number(visibleDiscs[i].dataset.speed)}rem`,
            autoAlpha: 0,
            duration: 1.1,
            stagger: 0.07,
            clearProps: "transform",
            scrollTrigger: { trigger: pileEl, start: "top 88%", once: true },
          });
          gsap.from(el.querySelector(`.${s.big}`), {
            y: 30,
            autoAlpha: 0,
            duration: 0.9,
            clearProps: "transform",
            scrollTrigger: { trigger: el.querySelector(`.${s.big}`), start: "top 85%", once: true },
          });
          gsap.from(el.querySelector(`.${s.small}`), {
            y: 20,
            autoAlpha: 0,
            duration: 0.8,
            clearProps: "transform",
            scrollTrigger: { trigger: el.querySelector(`.${s.small}`), start: "top 88%", once: true },
          });
        });

        mm.add(MOTION.scrollLinked, () => {
          const big = SplitText.create(el.querySelector(`.${s.big}`), { type: "lines,words,chars", linesClass: "line-mask" });
          gsap.from(big.chars, {
            yPercent: 90,
            autoAlpha: 0,
            stagger: 0.02,
            duration: 1.1,
            clearProps: "transform",
            scrollTrigger: { trigger: el.querySelector(`.${s.big}`), start: "top 80%", once: true },
          });
          const small = SplitText.create(el.querySelector(`.${s.small}`), { type: "lines", mask: "lines" });
          gsap.from(small.lines, {
            yPercent: 105,
            stagger: 0.08,
            duration: 1,
            clearProps: "transform",
            scrollTrigger: { trigger: el.querySelector(`.${s.small}`), start: "top 85%", once: true },
          });
          return () => {
            big.revert();
            small.revert();
          };
        });
      }

      // Letter cursor that trails the pointer over the quote.
      const area = el.querySelector<HTMLElement>(`.${s.quoteArea}`)!;
      const letters = gsap.utils.toArray<HTMLElement>(`.${s.cursor} span`, el);
      const fine = window.matchMedia("(pointer: fine)").matches;
      if (!fine || reduce) return () => mm.revert();
      const movers = letters.map((l, k) => ({
        x: gsap.quickTo(l, "x", { duration: 0.25 + k * 0.045, ease: "power3" }),
        y: gsap.quickTo(l, "y", { duration: 0.25 + k * 0.045, ease: "power3" }),
      }));
      const onMove = (e: PointerEvent) => movers.forEach((m) => (m.x(e.clientX + 14), m.y(e.clientY + 12)));
      const onEnter = (e: PointerEvent) => {
        letters.forEach((l) => gsap.set(l, { x: e.clientX + 14, y: e.clientY + 12 }));
        gsap.to(letters, { autoAlpha: 1, duration: 0.3, stagger: 0.02 });
      };
      const onLeave = () => gsap.to(letters, { autoAlpha: 0, duration: 0.3 });
      area.addEventListener("pointermove", onMove);
      area.addEventListener("pointerenter", onEnter);
      area.addEventListener("pointerleave", onLeave);
      return () => {
        area.removeEventListener("pointermove", onMove);
        area.removeEventListener("pointerenter", onEnter);
        area.removeEventListener("pointerleave", onLeave);
        mm.revert();
      };
    },
    root,
  );

  // Timeline shows the list three times so the active name can always centre.
  const strip = [...testimonials, ...testimonials, ...testimonials];

  return (
    <section ref={root} className={s.section} id="care" aria-labelledby="care-title">
      <div className={s.top} data-bg="#cbd6c0" data-theme="light">
        <p className={`${s.small} display`}>Treat your body to the care it deserves.</p>
        <ArrowDown className={s.arrow} aria-hidden="true" />
        <h2 id="care-title" className={`${s.big} display`}>
          The care your body deserves
        </h2>
        <div className={s.pile}>
          {pebbles.map((p) => (
            <span key={p.cls} className={`${s.disc} ${s.pebble} ${s[p.cls]}`} data-speed={p.speed} aria-hidden="true" />
          ))}
          {photos.map((p) => (
            <figure key={p.cls} className={`${s.disc} ${s.photo} ${s[p.cls]}`} data-speed={p.speed}>
              <Image src={p.src} alt={p.alt} fill sizes="(max-width: 899px) 45vw, 28vw" />
            </figure>
          ))}
        </div>
      </div>

      <div className={s.dome} data-bg="#f1efe4" data-theme="light">
        <h3 className={`${s.kicker} display`}>Kind words</h3>

        <div className={s.timeline} aria-hidden="true">
          <div className={s.strip} style={{ "--k": T + active, "--n": strip.length } as React.CSSProperties}>
            {strip.map((t, k) => (
              <button
                type="button"
                key={k}
                tabIndex={-1}
                className={`${s.stop} ${k % T === active ? s.on : ""}`}
                onClick={() => show(k % T)}
              >
                <span className="ui-sm">{String((k % T) + 1).padStart(2, "0")}</span>
                <span className="ui-sm">{t.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={s.quoteArea} onClick={() => show(activeRef.current + 1)}>
          <button type="button" className={`${s.nav} ${s.prev}`} onClick={(e) => (e.stopPropagation(), show(active - 1))} aria-label="Previous review">
            <ArrowLeft aria-hidden="true" />
          </button>
          <figure aria-live="polite">
            <blockquote className={`${s.quote} display`}>{testimonials[active].quote}</blockquote>
            <figcaption className={`${s.who} ui`}>{testimonials[active].name}</figcaption>
          </figure>
          <button type="button" className={`${s.nav} ${s.next}`} onClick={(e) => (e.stopPropagation(), show(active + 1))} aria-label="Next review">
            <ArrowRight aria-hidden="true" />
          </button>
        </div>

        <p className={`${s.source} ui-sm`}>Reviews as published on greendayspa.in</p>
      </div>

      <div className={s.cursor} aria-hidden="true">
        {CURSOR.map((c, k) => (
          <span key={k} className="ui">
            {c === " " ? " " : c}
          </span>
        ))}
      </div>
    </section>
  );
}
