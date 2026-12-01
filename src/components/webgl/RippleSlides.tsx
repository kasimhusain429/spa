"use client";

import Image from "next/image";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { createShaderPlane, GLSL_COMMON, loadTexture, releaseTexture, supportsWebGL, type ShaderPlane } from "./shaderPlane";

/**
 * Texture URL at the size the circle actually needs, via Next's image
 * optimiser (WebP/AVIF), instead of the full-size JPEG: ~640px on phones,
 * ~1200px on desktop. Widths must be in Next's default deviceSizes.
 */
const textureUrl = (src: string) => {
  const w = typeof window !== "undefined" && window.innerWidth < 900 ? 640 : 1200;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
};

const FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex0;
  uniform sampler2D uTex1;
  uniform vec2 uTexRes0;
  uniform vec2 uTexRes1;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uProgress;
  uniform float uHover;
  uniform vec2 uMouse;
  ${GLSL_COMMON}

  void main() {
    vec2 uv = vUv;
    vec2 c = uv - 0.5;
    float d = length(c);

    // Hover: a soft lens that follows the pointer.
    vec2 m = uMouse - 0.5;
    float lens = smoothstep(0.45, 0.0, length(uv - uMouse)) * uHover;
    uv -= (uv - uMouse) * lens * 0.12;
    uv += m * 0.015 * uHover;

    // Transition: the next image spreads from the centre like oil on water.
    float n = snoise(uv * 2.4 + uTime * 0.12) * 0.5 + 0.5;
    float r = uProgress * 1.35;
    float front = d + n * 0.18;
    float mask = 1.0 - smoothstep(r - 0.1, r, front);
    float ring = exp(-pow((front - r) * 20.0, 2.0)) * sin(uProgress * 3.14159);

    vec2 dir = d > 0.0001 ? c / d : vec2(0.0);
    vec2 uv0 = coverUv(uv + dir * uProgress * 0.07 * (1.0 - mask), uRes, uTexRes0);
    vec2 uv1 = coverUv(0.5 + (uv - 0.5) * (0.86 + 0.14 * uProgress) - dir * ring * 0.025, uRes, uTexRes1);

    vec3 a = texture2D(uTex0, uv0).rgb;
    vec3 b = texture2D(uTex1, uv1).rgb;
    vec3 col = mix(a, b, mask);
    col += ring * 0.14 * vec3(1.0, 0.9, 0.68);
    // Still grain: a per-frame grain reads as shimmer on high-DPR phones.
    col += (hash(vUv * uRes) - 0.5) * 0.03;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export type RippleSlidesHandle = {
  goTo: (index: number) => void;
};

/**
 * Circular slideshow surface. Falls back to stacked <img> crossfades
 * when WebGL is unavailable.
 */
export default function RippleSlides({
  images,
  alts,
  initial = 0,
  className,
  ref,
}: {
  images: string[];
  alts: string[];
  initial?: number;
  className?: string;
  ref?: Ref<RippleSlidesHandle>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const planeRef = useRef<ShaderPlane | null>(null);
  const current = useRef(initial);
  const queued = useRef<number | null>(null);
  const busy = useRef(false);
  const held = useRef(new Set<string>());
  // Only used when WebGL is unavailable: one <Image> showing the current slide.
  const [shown, setShown] = useState(initial);

  /** Load a slide's texture and remember it so it can be freed later. */
  const texture = (i: number) => {
    const url = textureUrl(images[i]);
    held.current.add(url);
    return loadTexture(url);
  };
  /** Keep only the current and next slides on the GPU. */
  const trim = (index: number) => {
    const keep = new Set([textureUrl(images[index]), textureUrl(images[(index + 1) % images.length])]);
    held.current.forEach((url) => {
      if (!keep.has(url)) {
        releaseTexture(url);
        held.current.delete(url);
      }
    });
  };

  const transition = async (index: number) => {
    const plane = planeRef.current;
    const wrap = wrapRef.current;
    if (index === current.current) return;
    wrap?.setAttribute("aria-label", alts[index]);
    if (!plane) {
      current.current = index;
      setShown(index);
      return;
    }
    if (busy.current) {
      queued.current = index;
      return;
    }
    busy.current = true;
    const tex = await texture(index);
    const u = plane.uniforms;
    u.uTex1.value = tex;
    u.uTexRes1.value.set(tex.image.width, tex.image.height);
    u.uProgress.value = 0;
    await gsap.to(u.uProgress, { value: 1, duration: 1.5, ease: "power2.inOut" });
    u.uTex0.value = tex;
    u.uTexRes0.value.set(tex.image.width, tex.image.height);
    u.uProgress.value = 0;
    current.current = index;
    busy.current = false;
    // Preload the next one so the following transition starts instantly,
    // and free everything else.
    texture((index + 1) % images.length).catch(() => {});
    trim(index);
    if (queued.current !== null) {
      const q = queued.current;
      queued.current = null;
      transition(q);
    }
  };

  useImperativeHandle(ref, () => ({ goTo: (i: number) => void transition(i) }));

  useEffect(() => {
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    if (!supportsWebGL()) {
      wrap.dataset.fallback = "true";
      return;
    }
    let plane: ShaderPlane;
    try {
      plane = createShaderPlane({
        canvas,
        fragmentShader: FRAGMENT,
        alpha: false,
        uniforms: {
          uTex0: { value: null },
          uTex1: { value: null },
          uTexRes0: { value: new THREE.Vector2(1, 1) },
          uTexRes1: { value: new THREE.Vector2(1, 1) },
          uProgress: { value: 0 },
          uHover: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        },
      });
    } catch {
      wrap.dataset.fallback = "true";
      return;
    }
    let disposed = false;
    const heldUrls = held.current;
    texture(current.current).then((t) => {
      if (disposed) return;
      plane.uniforms.uTex0.value = t;
      plane.uniforms.uTex1.value = t;
      plane.uniforms.uTexRes0.value.set(t.image.width, t.image.height);
      plane.uniforms.uTexRes1.value.set(t.image.width, t.image.height);
      planeRef.current = plane;
      wrap.dataset.gl = "true";
      texture((current.current + 1) % images.length).catch(() => {});
    });

    const hover = { v: 0, t: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // the lens is a hover effect
      const r = canvas.getBoundingClientRect();
      hover.tx = (e.clientX - r.left) / r.width;
      hover.ty = 1 - (e.clientY - r.top) / r.height;
      hover.t = 1;
    };
    const onLeave = () => (hover.t = 0);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);

    // Draw on demand: a still image is not redrawn 60 times a second.
    let dirty = true;
    let visible = false;
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        dirty = true;
      },
      { rootMargin: "120px" },
    );
    io.observe(wrap);
    const ro = new ResizeObserver(() => (dirty = true)); // resizing clears the canvas
    ro.observe(canvas);

    const tick = (time: number) => {
      if (!visible || document.hidden || !plane.uniforms.uTex0.value) return;
      const settling =
        Math.abs(hover.t - hover.v) > 0.002 ||
        Math.abs(hover.tx - hover.x) > 0.001 ||
        Math.abs(hover.ty - hover.y) > 0.001;
      if (!dirty && !busy.current && !settling) return;
      dirty = false;
      hover.v += (hover.t - hover.v) * 0.07;
      hover.x += (hover.tx - hover.x) * 0.1;
      hover.y += (hover.ty - hover.y) * 0.1;
      plane.uniforms.uTime.value = time;
      plane.uniforms.uHover.value = hover.v;
      plane.uniforms.uMouse.value.set(hover.x, hover.y);
      plane.render();
    };
    gsap.ticker.add(tick);

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      io.disconnect();
      ro.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      plane.dispose();
      planeRef.current = null;
      heldUrls.forEach((url) => releaseTexture(url));
      heldUrls.clear();
    };
    // images are static content
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={wrapRef} className={className} data-ripple role="img" aria-label={alts[initial]}>
      {/* One right-sized image: shown until WebGL is ready, or as the fallback.
          (Twelve stacked full-size JPEGs cost ~43 MB of decoded memory.) */}
      <Image src={images[shown]} alt="" fill sizes="(max-width: 899px) 80vw, 43rem" />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
