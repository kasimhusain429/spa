"use client";

import Link from "next/link";
import { useRef } from "react";
import { memberBenefits, plans } from "@/content/spa";
import { useGsap } from "@/lib/useGsap";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { Drop } from "@/components/Preloader";
import s from "./Membership.module.css";

export default function Membership() {
  const root = useRef<HTMLElement>(null);

  useGsap(
    () => {
      const el = root.current!;
      if (prefersReducedMotion()) return;
      gsap.from(el.querySelectorAll(`.${s.col}`), {
        y: 80,
        rotate: (i) => [-4, 3, -2, 4, -3][i] ?? 0,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.08,
        clearProps: "transform",
        scrollTrigger: { trigger: el.querySelector(`.${s.grid}`), start: "top 85%", once: true },
      });
      gsap.from(el.querySelector(`.${s.title}`), {
        yPercent: 40,
        autoAlpha: 0,
        duration: 1,
        clearProps: "transform",
        scrollTrigger: { trigger: el, start: "top 75%", once: true },
      });
    },
    root,
  );

  return (
    <section ref={root} className={s.section} id="membership" data-bg="#10291c" data-theme="dark" aria-labelledby="membership-title">
      <Drop className={s.icon} />
      <h2 id="membership-title" className={`${s.title} display`}>
        Membership
      </h2>
      <p className={`${s.lede} ui`}>
        Prioritise your wellness, pamper yourself regularly and enjoy exclusive benefits.
      </p>

      <ul className={s.grid}>
        {plans.map((p) => (
          <li key={p.slug} className={s.col}>
            <Link href={`/book?plan=${p.slug}`} className={s.card}>
              <h3 className={`${s.name} display`}>{p.name}</h3>
              <p className={`${s.sessions} ui`}>{p.sessions} sessions</p>
              <p className={`${s.price} display`}>
                <span className={s.rupee}>₹</span>
                {p.price}
              </p>
              <p className={`${s.validity} ui`}>Valid for {p.validity}</p>
              <p className={`${s.desc} ui-sm`}>{p.description}</p>
            </Link>
            <Link href={`/book?plan=${p.slug}`} className={`${s.cta} pill pill--brass`} tabIndex={-1} aria-hidden="true">
              Enquire
            </Link>
          </li>
        ))}
        <li className={`${s.col} ${s.benefitsCol}`}>
          <div className={s.benefits}>
            <h3 className={`${s.name} display`}>Member benefits</h3>
            <ul>
              {memberBenefits.map((b) => (
                <li key={b.title}>
                  <span className="display">{b.title}</span>
                  <span className="ui-sm">{b.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </li>
      </ul>

      <p className={`${s.foot} ui`}>All packages apply across every Green Day Spa centre in Chennai.</p>
    </section>
  );
}
