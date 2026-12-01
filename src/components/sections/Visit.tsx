"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { visitSteps } from "@/content/spa";
import { useGsap } from "@/lib/useGsap";
import { gsap, SplitText } from "@/lib/gsap";
import { Drop } from "@/components/Preloader";
import s from "./Visit.module.css";

// Final resting place of each card on the 1440×900 canvas: left, top (rem), rotation (deg)
const LAND = [
  [2, 5.5, -4],
  [20.5, 14, 3],
  [40, 9.5, -2.5],
  [60, 19.5, 4],
] as const;
// Stops on the big arc, in degrees from 12 o'clock
const STOPS = [-58, -24, 14, 46];

export default function Visit() {
  const root = useRef<HTMLElement>(null);

  useGsap(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();

      mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
        el.classList.add(s.pinned);
        const cards = gsap.utils.toArray<HTMLElement>(`.${s.card}`, el);
        const labels = gsap.utils.toArray<HTMLElement>(`.${s.label}`, el);
        const deck = el.querySelector<HTMLElement>(`.${s.deck}`)!;
        const rail = el.querySelector<HTMLElement>(`.${s.rail}`)!;

        const fitDeck = () => {
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          gsap.set(deck, { scale: Math.min(1, window.innerHeight / (58 * rem)) });
        };
        fitDeck();
        window.addEventListener("resize", fitDeck);

        cards.forEach((c, i) => {
          const [l, t, r] = LAND[i];
          gsap.set(c, { left: `${l}rem`, top: `${t}rem`, x: "70vw", y: "90vh", rotate: 28 - i * 6, autoAlpha: 1 });
          void r;
        });
        gsap.set(rail, { rotate: STOPS[0] - 30 });

        const split = SplitText.create(el.querySelector(`.${s.heading}`), { type: "words,chars" });
        gsap.from(split.chars, {
          yPercent: 80,
          autoAlpha: 0,
          stagger: 0.03,
          duration: 1,
          scrollTrigger: { trigger: el, start: "top 60%" },
        });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el.querySelector(`.${s.track}`),
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8,
          },
        });
        cards.forEach((c, i) => {
          const at = i * 1.2;
          tl.to(c, { x: 0, y: 0, rotate: LAND[i][2], duration: 1, ease: "calm" }, at)
            .to(rail, { rotate: STOPS[i], duration: 0.9, ease: "power2.inOut" }, at)
            .to(labels[i], { backgroundColor: "#c49a3a", color: "#10291c", scale: 1.15, duration: 0.3 }, at + 0.6);
        });
        tl.to({}, { duration: 0.8 });

        return () => {
          el.classList.remove(s.pinned);
          window.removeEventListener("resize", fitDeck);
          split.revert();
        };
      });

      mm.add("(max-width: 899px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.from(el.querySelectorAll(`.${s.card}`), {
          y: 40,
          rotate: 4,
          autoAlpha: 0,
          stagger: 0.08,
          duration: 0.9,
          clearProps: "transform",
          scrollTrigger: { trigger: el.querySelector(`.${s.deck}`), start: "top 85%", once: true },
        });
      });

      return () => mm.revert();
    },
    root,
  );

  return (
    <section ref={root} className={s.section} id="visit" data-bg="#cbd6c0" data-theme="light" aria-labelledby="visit-title">
      <div className={s.track}>
        <div className={s.stage}>
          <div className={s.circle} aria-hidden="true">
            {STOPS.map((a, i) => (
              <span key={a} className={`${s.label} ui`} style={{ "--a": `${a}deg` } as React.CSSProperties}>
                {i + 1}
              </span>
            ))}
            <div className={s.rail}>
              <Drop className={s.traveller} />
            </div>
          </div>

          <div className={s.copy}>
            <h2 id="visit-title" className={`${s.heading} display`}>
              Your visit
            </h2>
            <p className={`${s.lede} ui`}>Four quiet steps from your first call to your last exhale.</p>
          </div>

          <ol className={s.deck}>
            {visitSteps.map((step, i) => (
              <li key={step.title} className={s.card}>
                <span className={`${s.tab} ui-sm`}>Step</span>
                <h3 className={`${s.cardTitle} display`}>{step.title}</h3>
                <p className={`${s.num} display`} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}.
                </p>
                <p className={`${s.text} ui-sm`}>{step.text}</p>
                <div className={s.photo}>
                  <Image src={step.image} alt={step.alt} fill sizes="(max-width: 899px) 80vw, 28rem" />
                </div>
              </li>
            ))}
          </ol>

          <Link href="/book" className={`${s.book} pill pill--brass`}>
            Book now
          </Link>
        </div>
      </div>
    </section>
  );
}
