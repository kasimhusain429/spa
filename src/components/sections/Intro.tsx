"use client";

import Image from "next/image";
import { useRef } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { brand, story } from "@/content/spa";
import { useGsap } from "@/lib/useGsap";
import { gsap, ScrollTrigger, SplitText, prefersReducedMotion } from "@/lib/gsap";
import { intro } from "@/lib/intro";
import { MOTION } from "@/lib/motion";
import { openOverlay } from "@/lib/ui";
import HeroMedia, { type HeroMediaHandle } from "@/components/webgl/HeroMedia";
import { Drop } from "@/components/Preloader";
import s from "./Intro.module.css";

const portholes = [
  { cls: "p1", src: "/media/photos/entrance-buddha.jpg", speed: -0.12 },
  { cls: "p2", src: "/media/photos/lounge-ornate.jpg", speed: -0.25 },
  { cls: "l1", speed: -0.05 },
  { cls: "p3", src: "/media/photos/room-couple.jpg", speed: -0.32 },
  { cls: "l2", speed: -0.18 },
];

function Headline({ ghost = false }: { ghost?: boolean }) {
  const Tag = ghost ? "div" : "h1";
  return (
    <Tag className={`${s.headline} ${ghost ? s.ghost : ""}`} aria-hidden={ghost || undefined}>
      {!ghost && <span className="sr-only">Green Day Spa: </span>}
      <span className={`${s.left} display`} data-hl="left">
        <span className={s.row} data-split>
          Relax your
        </span>
        <span className={s.row} data-split>
          body.
        </span>
      </span>
      <span className={`${s.right} display`} data-hl="right">
        <span className={s.row} data-split>
          Refresh
        </span>
        <span className={s.row} data-split>
          your
        </span>
        <span className={s.row} data-split>
          mind.
        </span>
      </span>
    </Tag>
  );
}

export default function Intro() {
  const root = useRef<HTMLElement>(null);
  const media = useRef<HeroMediaHandle>(null);

  useGsap(
    () => {
      const el = root.current!;
      const hero = el.querySelector<HTMLElement>(`.${s.hero}`)!;
      const capsule = el.querySelector<HTMLElement>(`.${s.capsule}`)!;
      const ghostLayer = el.querySelector<HTMLElement>(`.${s.ghostLayer}`)!;
      const reduce = prefersReducedMotion();

      // Keep the knockout copy registered to the real headline.
      const align = () => {
        ghostLayer.style.left = `${-capsule.offsetLeft}px`;
        ghostLayer.style.top = `${-capsule.offsetTop}px`;
        ghostLayer.style.width = `${hero.clientWidth}px`;
        ghostLayer.style.height = `${hero.clientHeight}px`;
      };
      align();
      const ro = new ResizeObserver(align);
      ro.observe(hero);
      ro.observe(capsule);

      // ── Entrance (waits for the preloader iris) ──
      const groups = [...el.querySelectorAll<HTMLElement>(`.${s.headline}`)].map((h) =>
        SplitText.create(h.querySelectorAll("[data-split]"), { type: "chars", charsClass: s.char }),
      );
      const sub = SplitText.create(el.querySelector(`.${s.sub}`), { type: "lines", mask: "lines" });
      const actions = el.querySelectorAll(`.${s.actions} > *`);
      if (!reduce) {
        groups.forEach((g) => gsap.set(g.chars, { yPercent: 70, autoAlpha: 0 }));
        gsap.set(sub.lines, { yPercent: 110 });
        gsap.set(actions, { scale: 0 });
      }
      const off = intro.onDone(() => {
        media.current?.reveal(reduce ? 0.01 : 1.9);
        if (reduce) return;
        groups.forEach((g) =>
          gsap.to(g.chars, { yPercent: 0, autoAlpha: 1, duration: 1.25, stagger: 0.028, delay: 0.25 }),
        );
        gsap.to(sub.lines, { yPercent: 0, duration: 1, stagger: 0.08, delay: 0.85 });
        gsap.to(actions, { scale: 1, duration: 0.9, stagger: 0.08, delay: 1, ease: "back.out(1.8)" });
      });

      if (reduce) {
        return () => {
          ro.disconnect();
          off();
        };
      }

      const mm = gsap.matchMedia();

      // ── Statement lines rise out of masks ──
      const statement = SplitText.create(el.querySelector(`.${s.statement}`), {
        type: "lines",
        mask: "lines",
        linesClass: "line-mask",
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 105,
            duration: 1.2,
            stagger: 0.09,
            clearProps: "transform",
            scrollTrigger: { trigger: self.elements[0], start: "top 82%", once: true },
          });
        },
      });

      // ── Portholes + Hero scrub + Oil stream ──
      // Mouse/trackpad: scrub hero parallax, porthole drift, and oil stream.
      // Touch: scale portholes in once on arrival, then stay put (see lib/motion).
      const balls = [...el.querySelectorAll<HTMLElement>(`.${s.ball}`)].filter(
        (b) => getComputedStyle(b).display !== "none",
      );
      const svg = el.querySelector<SVGSVGElement>(`.${s.stream}`)!;
      const path = svg.querySelector("path")!;
      const dropEl = el.querySelector<HTMLElement>(`.${s.streamDrop}`)!;
      const btn = el.querySelector<HTMLElement>(`.${s.storyBtn}`)!;
      const about = el.querySelector<HTMLElement>(`.${s.about}`)!;

      mm.add(MOTION.scrollLinked, () => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: "bottom top",
              scrub: true,
              onUpdate: (self) => media.current?.setScroll(self.progress),
            },
          })
          .to(el.querySelectorAll('[data-hl="left"]'), { y: "-14rem", ease: "none" }, 0)
          .to(el.querySelectorAll('[data-hl="right"]'), { y: "-7rem", ease: "none" }, 0)
          .to(sub.lines, { yPercent: -60, autoAlpha: 0, ease: "none", stagger: 0.02 }, 0);

        balls.forEach((b) => {
          gsap.fromTo(
            b,
            { scale: 0.72, yPercent: 0 },
            {
              scale: 1,
              yPercent: Number(b.dataset.speed) * 100,
              ease: "none",
              scrollTrigger: { trigger: b, start: "top bottom", end: "bottom top", scrub: true },
            },
          );
        });

        if (getComputedStyle(svg).display === "none") return;

        const layout = () => {
          // Coordinates are relative to the stream SVG, which starts one
          // viewport above the about block so it can begin inside the hero.
          const base = svg.getBoundingClientRect();
          const c = capsule.getBoundingClientRect();
          const b = btn.getBoundingClientRect();
          const x0 = c.left + c.width / 2 - base.left;
          const y0 = c.bottom - base.top - 2;
          const x1 = b.left + b.width / 2 - base.left;
          const y1 = b.top - base.top + b.height * 0.5;
          const h = y1 - y0;
          svg.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
          // Falls briefly, then swings out past the right edge of the statement
          // before settling onto the button, so it never crosses the copy.
          const swing = b.width * 0.45;
          path.setAttribute(
            "d",
            `M${x0},${y0} C${x0},${y0 + h * 0.18} ${x1 + swing},${y0 + h * 0.05} ${x1 + swing * 0.85},${y0 + h * 0.45} S${x1},${y1 - h * 0.15} ${x1},${y1}`,
          );
        };
        layout();
        const draw = gsap.fromTo(
          path,
          { drawSVG: "0%" },
          {
            drawSVG: "100%",
            ease: "none",
            scrollTrigger: {
              trigger: about,
              start: "top 70%",
              endTrigger: btn,
              end: "center 62%",
              scrub: 0.6,
              onUpdate(self) {
                const len = path.getTotalLength();
                const pt = path.getPointAtLength(len * self.progress);
                const back = path.getPointAtLength(Math.max(0, len * self.progress - 2));
                const ang = (Math.atan2(pt.y - back.y, pt.x - back.x) * 180) / Math.PI - 90;
                gsap.set(dropEl, {
                  x: pt.x,
                  y: pt.y,
                  rotate: ang,
                  autoAlpha: self.progress > 0.01 && self.progress < 0.99 ? 1 : 0,
                });
              },
            },
          },
        );
        ScrollTrigger.addEventListener("refresh", layout);
        return () => {
          draw.scrollTrigger?.kill();
          ScrollTrigger.removeEventListener("refresh", layout);
        };
      });

      mm.add(MOTION.entranceOnly, () => {
        balls.forEach((b) => {
          gsap.from(b, {
            scale: 0.8,
            autoAlpha: 0,
            duration: 1.4,
            clearProps: "transform",
            scrollTrigger: { trigger: b, start: "top 92%", once: true },
          });
        });
      });

      return () => {
        ro.disconnect();
        off();
        statement.revert();
        mm.revert();
      };
    },
    root,
  );

  return (
    <section ref={root} className={s.intro} id="top" data-bg="#f1efe4" data-theme="light">
      <div className={s.hero}>
        <div className={s.capsule}>
          <HeroMedia ref={media} className={s.media} />
          <div className={s.ghostLayer} aria-hidden="true">
            <Headline ghost />
          </div>
        </div>

        <Headline />

        <p className={`${s.sub} ui`}>{brand.positioning}</p>

        <div className={s.actions}>
          <button type="button" className={s.icon} onClick={() => openOverlay("branches")} aria-label="Call a branch">
            <Phone aria-hidden="true" />
          </button>
          <a className={s.icon} href={`mailto:${brand.email}`} aria-label={`Email ${brand.email}`}>
            <Mail aria-hidden="true" />
          </a>
          <a className={s.icon} href="#branches" aria-label="See branch addresses">
            <MapPin aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className={s.about} id="about">
        <div className={s.balls} aria-hidden="true">
          {portholes.map((p) => (
            <div key={p.cls} className={`${s.ball} ${s[p.cls]}`} data-speed={p.speed}>
              {p.src ? (
                <Image src={p.src} alt="" fill sizes="(max-width: 899px) 60vw, 36vw" />
              ) : (
                <span className={s.seam} />
              )}
            </div>
          ))}
        </div>

        <svg className={s.stream} aria-hidden="true">
          <path fill="none" stroke="var(--brass)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div className={s.streamDrop} aria-hidden="true">
          <Drop />
        </div>

        <div className={s.statementWrap}>
          <p className={`${s.statement} display`}>{story.intro}</p>
          <button type="button" className={`${s.storyBtn} display`} onClick={() => openOverlay("story")}>
            Our story <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>
    </section>
  );
}
