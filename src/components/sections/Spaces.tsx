"use client";

import Image from "next/image";
import { useRef } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { brand, branches, formatPhone, galleryPhotos, mapsUrl } from "@/content/spa";
import { useGsap } from "@/lib/useGsap";
import { gsap, loadDraggable, prefersReducedMotion } from "@/lib/gsap";
import { MOTION } from "@/lib/motion";
import s from "./Spaces.module.css";

// Scatter layout on the 1440 canvas: left %, top rem, width rem, rotation, parallax speed
const SCATTER: [number, number, number, number, number][] = [
  [2, 6, 15, -4, 0.25],
  [19, 1, 13, 3, 0.45],
  [70, 3, 15, 2, 0.3],
  [86, 13, 12, -3, 0.55],
  [0, 30, 13, 2, 0.6],
  [12, 44, 16, -2, 0.35],
  [40, 49, 14, 3, 0.5],
  [78, 34, 16, -2, 0.4],
  [62, 52, 13, 4, 0.65],
  [27, 60, 12, -5, 0.3],
  [88, 54, 11, 2, 0.5],
  [52, 0, 9, -3, 0.2],
];

export default function Spaces() {
  const root = useRef<HTMLElement>(null);

  useGsap(
    () => {
      const el = root.current!;
      const reduce = prefersReducedMotion();
      const mm = gsap.matchMedia();
      if (!reduce) {
        const wallEl = el.querySelector(`.${s.wall}`);
        const tiles = gsap.utils.toArray<HTMLElement>(`.${s.tileWrap}`, el);
        // Mouse/trackpad: the dome grows and the photos drift with the scroll.
        mm.add(MOTION.scrollLinked, () => {
          gsap.fromTo(
            el.querySelector(`.${s.rise}`),
            { scaleY: 0.25, scaleX: 0.7 },
            {
              scaleY: 1,
              scaleX: 1,
              ease: "none",
              scrollTrigger: { trigger: el, start: "top bottom", end: "top 20%", scrub: true },
            },
          );
          tiles.forEach((t) => {
            const sp = Number(t.dataset.speed);
            gsap.fromTo(
              t,
              { y: `${sp * 40}vh` },
              { y: `${-sp * 12}vh`, ease: "none", scrollTrigger: { trigger: wallEl, start: "top bottom", end: "bottom top", scrub: true } },
            );
          });
        });
        // Touch: the dome is simply there; only animate visible photos once.
        mm.add(MOTION.entranceOnly, () => {
          const visibleTiles = tiles.filter((t) => getComputedStyle(t).display !== "none");
          gsap.from(visibleTiles, {
            y: (i: number) => `${4 * Number(visibleTiles[i].dataset.speed) + 2}rem`,
            autoAlpha: 0,
            duration: 1,
            stagger: 0.05,
            clearProps: "transform",
            scrollTrigger: { trigger: wallEl, start: "top 85%", once: true },
          });
        });
        gsap.from(el.querySelectorAll(`.${s.row}`), {
          y: 40,
          autoAlpha: 0,
          stagger: 0.07,
          duration: 0.9,
          clearProps: "transform",
          scrollTrigger: { trigger: el.querySelector(`.${s.list}`), start: "top 85%", once: true },
        });
      }

      // Tiles can be picked up and thrown around: mouse/trackpad only, and the
      // plugin is only loaded there (see loadDraggable for why).
      let drags: { kill: () => void }[] = [];
      let cancelled = false;
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const wall = el.querySelector<HTMLElement>(`.${s.wall}`)!;
        loadDraggable().then((Draggable) => {
          if (cancelled) return;
          drags = Draggable.create(el.querySelectorAll(`.${s.tile}`), {
            type: "x,y",
            bounds: wall,
            inertia: true,
            zIndexBoost: true,
            onPress() {
              gsap.to(this.target, { scale: 1.06, rotate: 0, duration: 0.3 });
            },
            onRelease() {
              gsap.to(this.target, { scale: 1, duration: 0.5 });
            },
          });
        });
      }
      return () => {
        cancelled = true;
        drags.forEach((d) => d.kill());
        mm.revert();
      };
    },
    root,
  );

  return (
    <section ref={root} className={s.section} id="spaces" data-bg="#f1efe4" data-theme="light" aria-labelledby="spaces-title">
      <div className={s.rise} aria-hidden="true" />

      <div className={s.wall}>
        <p className={`${s.side} ${s.sideL} ui`}>Step inside</p>
        <p className={`${s.side} ${s.sideR} ui`}>our spaces</p>

        <div className={s.center}>
          <p className={`${s.find} display`}>
            Find us here <MapPin aria-hidden="true" />
          </p>
          <h2 id="spaces-title" className={`${s.cities} display`}>
            Chennai and Puducherry
          </h2>
          <p className={`${s.drag} ui-sm`}>Drag the photos to look around</p>
        </div>

        {galleryPhotos.map((p, i) => {
          const [left, top, w, rot, speed] = SCATTER[i];
          return (
            <div
              key={p.src}
              className={s.tileWrap}
              data-speed={speed}
              data-i={i}
              style={{ left: `${left}%`, top: `${top}rem`, width: `${w}rem` }}
            >
              <figure className={s.tile} style={{ rotate: `${rot}deg` }}>
                <Image
                  src={p.src}
                  alt={p.alt}
                  width={p.src.includes("buddha-light") ? 540 : 640}
                  height={p.src.includes("buddha-light") ? 960 : p.src.includes("exterior") ? 360 : 425}
                  sizes="(max-width: 899px) 40vw, 16rem"
                  draggable={false}
                />
              </figure>
            </div>
          );
        })}
      </div>

      <div className={s.branches} id="branches">
        <div className={s.listHead}>
          <h2 className={`${s.listTitle} display`}>Our branches</h2>
          <p className={`${s.hours} ui`}>{brand.hours}</p>
        </div>
        <ul className={s.list}>
          {branches.map((b) => (
            <li key={b.id} className={s.row}>
              <h3 className={`${s.bName} display`}>{b.name}</h3>
              <p className={`${s.addr} ui-sm`}>{b.address}</p>
              <div className={s.tels}>
                {b.phones.map((p) => (
                  <a key={p} href={`tel:${p}`} className="ui u-link">
                    {formatPhone(p)}
                  </a>
                ))}
              </div>
              <a href={mapsUrl(b)} target="_blank" rel="noreferrer" className={`${s.dir} ui`}>
                Directions <ArrowUpRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
