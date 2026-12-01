"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { createShaderPlane, GLSL_COMMON, loadTexture, supportsWebGL, type ShaderPlane } from "./shaderPlane";

const FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uTexRes;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uStrength;
  uniform float uReveal;
  uniform float uScroll;
  ${GLSL_COMMON}

  void main() {
    vec2 uv = vUv;
    float aspect = uRes.x / uRes.y;

    // Scroll: slow push-in and drift, like a camera settling.
    vec2 cuv = coverUv(uv, uRes, uTexRes);
    cuv = (cuv - 0.5) / (1.0 + 0.16 * uScroll) + 0.5;
    cuv.y += 0.05 * uScroll;

    // Ambient: the surface breathes like warm oil.
    float t = uTime * 0.22;
    cuv += 0.0035 * vec2(snoise(uv * 2.6 + t), snoise(uv * 2.6 - t + 7.31));

    // Pointer ripple, scaled by pointer speed.
    vec2 p = vec2((uv.x - uMouse.x) * aspect, uv.y - uMouse.y);
    float d = length(p);
    float wave = sin(d * 34.0 - uTime * 4.5) * exp(-d * 5.0) * uStrength;
    vec2 dir = d > 0.0001 ? p / d : vec2(0.0);
    vec2 off = dir * wave * 0.014;

    vec3 col;
    col.r = texture2D(uTex, cuv + off * 1.35).r;
    col.g = texture2D(uTex, cuv + off).g;
    col.b = texture2D(uTex, cuv + off * 0.7).b;
    col = spaGrade(col, 0.42);
    col += wave * 0.035;

    // Vignette + grain
    col *= mix(1.0, smoothstep(1.15, 0.25, length((uv - 0.5) * vec2(1.0, 1.3))), 0.35);
    col += (hash(uv * uRes + fract(uTime)) - 0.5) * 0.035;

    // Reveal rises from the bottom with a soft, liquid edge.
    float edge = uReveal * 1.3 - uv.y - 0.15 + 0.07 * snoise(vec2(uv.x * 3.2, uTime * 0.35));
    float mask = smoothstep(0.0, 0.05, edge);

    gl_FragColor = vec4(col * mask, mask);
  }
`;

export type HeroMediaHandle = {
  /** Plays the liquid reveal; resolves when done. */
  reveal: (duration?: number) => gsap.core.Tween | null;
  setScroll: (p: number) => void;
};

export default function HeroMedia({
  className,
  ref,
}: {
  className?: string;
  ref?: Ref<HeroMediaHandle>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const planeRef = useRef<ShaderPlane | null>(null);
  const state = useRef({ reveal: { value: 0 }, scroll: 0, glReady: false });

  useImperativeHandle(ref, () => ({
    reveal(duration = 1.8) {
      const target = planeRef.current ? planeRef.current.uniforms.uReveal : state.current.reveal;
      if (!planeRef.current && wrapRef.current) {
        // No WebGL: reveal the plain video with a clip-path instead.
        return gsap.fromTo(
          wrapRef.current,
          { clipPath: "inset(100% 0 0 0)" },
          { clipPath: "inset(0% 0 0 0)", duration, ease: "calm" },
        );
      }
      return gsap.to(target, { value: 1, duration, ease: "power2.inOut" });
    },
    setScroll(p: number) {
      state.current.scroll = p;
      if (planeRef.current) planeRef.current.uniforms.uScroll.value = p;
      else if (videoRef.current) videoRef.current.style.transform = `scale(${1 + 0.16 * p})`;
    },
  }));

  useEffect(() => {
    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const small = window.innerWidth < 900;
    video.src = small ? "/media/video/ritual-720.mp4" : "/media/video/ritual.mp4";
    const play = () =>
      video.play().catch(() => {
        /* autoplay can be refused (low-power mode); the poster stays */
      });
    play();

    // Only decode while the capsule is on screen: a playing video keeps the
    // phone's decoder and GPU busy for the rest of the page otherwise.
    const playback = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) play();
        else video.pause();
      },
      { rootMargin: "100px" },
    );
    playback.observe(wrap);

    if (!supportsWebGL()) {
      wrap.dataset.fallback = "true";
      return () => playback.disconnect();
    }

    let plane: ShaderPlane;
    try {
      plane = createShaderPlane({
        canvas,
        fragmentShader: FRAGMENT,
        uniforms: {
          uTex: { value: null },
          uTexRes: { value: new THREE.Vector2(1280, 720) },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uStrength: { value: 0 },
          uReveal: { value: state.current.reveal.value },
          uScroll: { value: state.current.scroll },
        },
      });
    } catch {
      wrap.dataset.fallback = "true";
      return () => playback.disconnect();
    }
    planeRef.current = plane;

    let disposed = false;
    let videoTex: THREE.VideoTexture | null = null;
    loadTexture("/media/video/ritual-poster.jpg").then((t) => {
      if (!disposed && !videoTex) plane.uniforms.uTex.value = t;
    });
    const attachVideo = () => {
      if (disposed || videoTex) return;
      videoTex = new THREE.VideoTexture(video);
      videoTex.colorSpace = THREE.NoColorSpace;
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.generateMipmaps = false;
      plane.uniforms.uTex.value = videoTex;
      plane.uniforms.uTexRes.value.set(video.videoWidth || 1280, video.videoHeight || 720);
    };
    if (video.readyState >= 2 && !video.paused) attachVideo();
    video.addEventListener("playing", attachVideo);
    wrap.dataset.gl = "true";

    // Pointer → ripple centre and strength (decays when the pointer rests).
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, speed: 0, strength: 0 };
    let lastX = 0;
    let lastY = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = 1 - (e.clientY - r.top) / r.height;
      const inside = mouse.tx > -0.3 && mouse.tx < 1.3 && mouse.ty > -0.2 && mouse.ty < 1.2;
      const v = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;
      mouse.speed = inside ? Math.min(1, mouse.speed + v / 260) : mouse.speed;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // Render only while visible.
    let visible = true;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: "100px" });
    io.observe(wrap);

    const tick = (time: number, dt: number) => {
      if (!visible || document.hidden) return;
      const u = plane.uniforms;
      u.uTime.value = time;
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      mouse.speed *= 0.95;
      mouse.strength += (mouse.speed - mouse.strength) * 0.06;
      u.uMouse.value.set(mouse.x, mouse.y);
      u.uStrength.value = mouse.strength;
      if (videoTex) videoTex.needsUpdate = true;
      plane.render();
      void dt;
    };
    gsap.ticker.add(tick);

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      io.disconnect();
      playback.disconnect();
      window.removeEventListener("pointermove", onMove);
      video.removeEventListener("playing", attachVideo);
      videoTex?.dispose();
      plane.dispose();
      planeRef.current = null;
    };
  }, []);

  return (
    <div ref={wrapRef} className={className} data-hero-media>
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        poster="/media/video/ritual-poster.jpg"
        aria-hidden="true"
        tabIndex={-1}
      />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
