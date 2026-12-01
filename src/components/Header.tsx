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
    let hidden = false;
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate(self) {
        const shouldHide = self.direction === 1 && self.scroll() > window.innerHeight * 0.6;
        if (shouldHide !== hidden) {
          hidden = shouldHide;
          el.dataset.hidden = String(hidden);
        }
      },
    });
    return () => st.kill();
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
