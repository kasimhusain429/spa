"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowDown, Plus } from "lucide-react";
import { brand, faqs } from "@/content/spa";
import { useGsap } from "@/lib/useGsap";
import { gsap, ScrollTrigger, SplitText, prefersReducedMotion } from "@/lib/gsap";
import { MOTION } from "@/lib/motion";
import { openOverlay } from "@/lib/ui";
import { Drop } from "@/components/Preloader";
import s from "./Questions.module.css";

const drops = [
  { x: 6, y: 10, r: -20, z: 1.2 },
  { x: 16, y: 58, r: 15, z: 0.8 },
  { x: 30, y: 22, r: -8, z: 0.6 },
  { x: 74, y: 12, r: 24, z: 1 },
  { x: 86, y: 44, r: -12, z: 1.3 },
  { x: 66, y: 66, r: 10, z: 0.7 },
  { x: 92, y: 78, r: -28, z: 0.9 },
  { x: 8, y: 84, r: 18, z: 1.1 },
  { x: 47, y: 4, r: 6, z: 0.5 },
];

export default function Questions() {
  const root = useRef<HTMLElement>(null);

  useGsap(
    () => {
      const el = root.current!;
      if (prefersReducedMotion()) return;

      // The bob itself is a CSS animation (runs on the compositor, off the
      // main thread); it only plays while the section is on screen.
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => (el.dataset.inview = String(self.isActive)),
      });

      // Mouse/trackpad only: drops drift at their own depth as you scroll, and headline splits per-char.
      const mm = gsap.matchMedia();
      mm.add(MOTION.scrollLinked, () => {
        el.querySelectorAll<HTMLElement>(`.${s.float}`).forEach((d) => {
          const z = Number(d.dataset.z);
          gsap.fromTo(
            d.parentElement,
            { y: `${30 * z}vh` },
            { y: `${-30 * z}vh`, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } },
          );
        });
        const split = SplitText.create(el.querySelector(`.${s.big}`), { type: "words,chars" });
        gsap.from(split.chars, {
          yPercent: 90,
          autoAlpha: 0,
          stagger: 0.03,
          duration: 1.1,
          clearProps: "transform",
          scrollTrigger: { trigger: el.querySelector(`.${s.big}`), start: "top 80%", once: true },
        });
        return () => split.revert();
      });

      mm.add(MOTION.entranceOnly, () => {
        gsap.from(el.querySelector(`.${s.big}`), {
          y: 30,
          autoAlpha: 0,
          duration: 0.9,
          clearProps: "transform",
          scrollTrigger: { trigger: el.querySelector(`.${s.big}`), start: "top 85%", once: true },
        });
      });

      gsap.from(el.querySelectorAll(`.${s.faq} details`), {
        y: 30,
        autoAlpha: 0,
        stagger: 0.06,
        duration: 0.9,
        clearProps: "transform",
        scrollTrigger: { trigger: el.querySelector(`.${s.faq}`), start: "top 85%", once: true },
      });
      return () => mm.revert();
    },
    root,
  );

  const onToggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const d = e.currentTarget;
    if (!d.open || prefersReducedMotion()) return;
    gsap.from(d.querySelector("p"), { height: 0, autoAlpha: 0, duration: 0.6, ease: "calm", clearProps: "height" });
  };

  return (
    <section ref={root} className={s.section} id="questions" data-bg="#10291c" data-theme="dark" aria-labelledby="questions-title">
      <div className={s.drops} aria-hidden="true">
        {drops.map((d, i) => (
          <div key={i} className={s.slot} data-low={d.y > 50} style={{ left: `${d.x}%`, top: `${d.y}%` }}>
            <div
              className={s.float}
              data-z={d.z}
              style={
                {
                  rotate: `${d.r}deg`,
                  scale: String(d.z),
                  "--bob-dur": `${2.4 + i * 0.3}s`,
                  "--bob-delay": `${-i * 0.7}s`,
                } as React.CSSProperties
              }
            >
              <Drop />
            </div>
          </div>
        ))}
      </div>

      <div className={s.inner}>
        <p className={`${s.kicker} display`}>Book your ritual</p>
        <ArrowDown className={s.arrow} aria-hidden="true" />
        <h2 id="questions-title" className={`${s.big} display`}>
          Have
          <br />
          questions?
        </h2>
        <p className={`${s.contact} display`}>
          Write to{" "}
          <a href={`mailto:${brand.email}`} className="u-link">
            {brand.email}
          </a>
        </p>
        <div className={s.ctas}>
          <button type="button" className="pill pill--linen" onClick={() => openOverlay("branches")}>
            Call a branch
          </button>
          <Link href="/book" className="pill pill--brass">
            Book now
          </Link>
        </div>
        <p className={`${s.note} ui`}>{brand.helplineHours}</p>

        <div className={s.faq}>
          {faqs.map((f) => (
            <details key={f.q} onToggle={onToggle}>
              <summary>
                <span className="display">{f.q}</span>
                <Plus aria-hidden="true" />
              </summary>
              <p className="body-copy">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
