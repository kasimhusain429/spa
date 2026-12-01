"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap, registerGsap } from "@/lib/gsap";
import { onOverlay, type Overlay } from "@/lib/ui";
import { lockScroll, unlockScroll } from "@/components/providers/SmoothScroll";
import { brand, branches, formatPhone, mapsUrl, story } from "@/content/spa";
import { navLinks } from "./Header";
import s from "./Overlays.module.css";

/**
 * One native <dialog> per overlay: the browser handles focus trapping,
 * Esc to close and inert background; GSAP handles the motion.
 */
export default function Overlays() {
  const [open, setOpen] = useState<Overlay | null>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const branchesRef = useRef<HTMLDialogElement>(null);
  const storyRef = useRef<HTMLDialogElement>(null);
  const dialogFor = (name: Overlay) =>
    name === "menu" ? menuRef.current : name === "branches" ? branchesRef.current : storyRef.current;

  useEffect(() => onOverlay((name) => setOpen(name)), []);

  useEffect(() => {
    registerGsap();
    if (!open) return;
    const dlg = dialogFor(open)!;
    if (!dlg.open) dlg.showModal();
    lockScroll();
    const panel = dlg.querySelector("[data-panel]");
    const items = dlg.querySelectorAll("[data-item]");
    const tl = gsap.timeline();
    tl.fromTo(dlg, { "--fade": 0 }, { "--fade": 1, duration: 0.5, ease: "power2.out" });
    if (open === "story") tl.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: 0.9 }, 0);
    else tl.fromTo(panel, { yPercent: -100 }, { yPercent: 0, duration: 0.9 }, 0);
    tl.from(items, { y: 40, autoAlpha: 0, duration: 0.8, stagger: 0.05 }, 0.25);

    const onClose = () => {
      unlockScroll();
      setOpen(null);
    };
    dlg.addEventListener("close", onClose);
    return () => {
      dlg.removeEventListener("close", onClose);
      tl.kill();
    };
     
  }, [open]);

  const close = (name: Overlay) => {
    const dlg = dialogFor(name);
    if (!dlg) return;
    const panel = dlg.querySelector("[data-panel]");
    // Restart scrolling now, not on the dialog's close event: Lenis.start()
    // resets any in-flight scroll, which would cut short a menu link's jump.
    unlockScroll();
    gsap
      .timeline({ onComplete: () => dlg.close() })
      .to(panel, name === "story" ? { xPercent: 100, duration: 0.6, ease: "power2.in" } : { yPercent: -100, duration: 0.6, ease: "power2.in" })
      .to(dlg, { "--fade": 0, duration: 0.4 }, 0.1);
  };

  const backdropClose = (name: Overlay) => (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) close(name);
  };

  return (
    <>
      <dialog
        ref={menuRef}
        className={`${s.dialog} ${s.top}`}
        aria-label="Menu"
        onClick={backdropClose("menu")}
        onCancel={(e) => {
          e.preventDefault();
          close("menu");
        }}
      >
        <div className={`${s.panel} ${s.menuPanel}`} data-panel>
          <button type="button" className={`${s.close} ui`} onClick={() => close("menu")}>
            Close
          </button>
          <nav aria-label="Menu">
            <ul className={s.menuList}>
              {navLinks.map((l) => (
                <li key={l.href} data-item>
                  <a href={l.href} className="display" onClick={() => close("menu")}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className={s.menuFoot} data-item>
            <Link href="/book" className="pill" onClick={() => close("menu")}>
              Book now
            </Link>
            <a href={`mailto:${brand.email}`} className="ui u-link">
              {brand.email}
            </a>
          </div>
        </div>
      </dialog>

      <dialog
        ref={branchesRef}
        className={`${s.dialog} ${s.top}`}
        aria-labelledby="branches-title"
        onClick={backdropClose("branches")}
        onCancel={(e) => {
          e.preventDefault();
          close("branches");
        }}
      >
        <div className={`${s.panel} ${s.branchPanel}`} data-panel>
          <button type="button" className={`${s.close} ui`} onClick={() => close("branches")}>
            Close
          </button>
          <h2 id="branches-title" className={`${s.dialogTitle} display`} data-item>
            Call your branch
          </h2>
          <p className={`${s.note} ui`} data-item>
            {brand.helplineHours}. Spa open daily, 10:00 am – 9:30 pm.
          </p>
          <ul className={s.branchList}>
            {branches.map((b) => (
              <li key={b.id} data-item>
                <p className={`${s.branchName} display`}>{b.name}</p>
                <div className={s.phones}>
                  {b.phones.map((p) => (
                    <a key={p} href={`tel:${p}`} className="pill pill--ghost">
                      {formatPhone(p)}
                    </a>
                  ))}
                </div>
                <a href={mapsUrl(b)} target="_blank" rel="noreferrer" className={`${s.dir} ui u-link`}>
                  Directions
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>

      <dialog
        ref={storyRef}
        className={`${s.dialog} ${s.side}`}
        aria-labelledby="story-title"
        onClick={backdropClose("story")}
        onCancel={(e) => {
          e.preventDefault();
          close("story");
        }}
      >
        <div className={`${s.panel} ${s.storyPanel}`} data-panel>
          <button type="button" className={`${s.close} ui`} onClick={() => close("story")}>
            Close
          </button>
          <h2 id="story-title" className={`${s.dialogTitle} display`} data-item>
            Our story
          </h2>
          <p className={`${s.lead} display`} data-item>
            {story.intro}
          </p>
          {story.paragraphs.map((p) => (
            <p key={p} className="body-copy" data-item>
              {p}
            </p>
          ))}
          <h3 className={`${s.subTitle} display`} data-item>
            Why guests choose us
          </h3>
          <dl className={s.why}>
            {story.why.map((w) => (
              <div key={w.title} data-item>
                <dt className="display">{w.title}</dt>
                <dd className="body-copy">{w.text}</dd>
              </div>
            ))}
          </dl>
          <h3 className={`${s.subTitle} display`} data-item>
            Hygiene and safety promise
          </h3>
          <ul className={s.hygiene}>
            {story.hygiene.map((h) => (
              <li key={h} className="body-copy" data-item>
                {h}
              </li>
            ))}
          </ul>
          <div data-item>
            <Link href="/book" className="pill" onClick={() => close("story")}>
              Book now
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
