"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/gsap";
import { intro } from "@/lib/intro";
import { openOverlay } from "@/lib/ui";
import s from "./Header.module.css";

export const navLinks = [
  { href: "/#treatments", label: "Treatments" },
  { href: "/#visit", label: "Your visit" },
  { href: "/#membership", label: "Membership" },
  { href: "/#branches", label: "Branches" },
  { href: "/#questions", label: "Questions" },
];

export default function Header({ instant = false }: { instant?: boolean }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerGsap();
    const el = ref.current!;
    if (!instant) {
      gsap.set(el, { autoAlpha: 0, y: -20 });
      intro.onDone(() =>
        gsap.to(el, { autoAlpha: 1, y: 0, duration: 1, delay: 0.2, clearProps: "transform" }),
      );
    }
    // Hide on a deliberate scroll down, show on a deliberate scroll up. The
    // 12px dead zone stops momentum and address-bar bounces on phones from
    // flicking the header back and forth.
    let hidden = false;
    let anchor = 0;
    let lastDir = 0;
    let threshold = window.innerHeight * 0.6;
    const updateThreshold = () => {
      threshold = window.innerHeight * 0.6;
    };
    ScrollTrigger.addEventListener("refresh", updateThreshold);
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate(self) {
        const y = self.scroll();
        if (self.direction !== lastDir) {
          lastDir = self.direction;
          anchor = y;
        }
        let next = hidden;
        if (y < threshold) next = false;
        else if (y - anchor > 12) next = true;
        else if (anchor - y > 12) next = false;
        if (next !== hidden) {
          hidden = next;
          el.dataset.hidden = String(hidden);
        }
      },
    });
    return () => {
      ScrollTrigger.removeEventListener("refresh", updateThreshold);
      st.kill();
    };
  }, [instant]);

  return (
    <header ref={ref} className={s.header}>
      <button type="button" className={`${s.mobileBtn} ui`} onClick={() => openOverlay("menu")}>
        Menu
      </button>

      <Link href="/" className={s.logo} aria-label="Green Day Spa, home">
        <Image src="/media/logo.png" alt="" width={146} height={90} preload />
      </Link>

      <nav className={s.nav} aria-label="Main">
        <ul>
          {navLinks.map((l) => (
            <li key={l.href}>
              <a href={l.href} className={`${s.link} ui u-link`}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Link href="/book" className={`${s.book} display`}>
        <span>Book now</span>
      </Link>
      <Link href="/book" className={`${s.mobileBtn} ${s.mobileBook} ui`}>
        Book
      </Link>
    </header>
  );
}
