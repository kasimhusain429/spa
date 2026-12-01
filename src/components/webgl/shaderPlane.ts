"use client";

import * as THREE from "three";

/**
 * A single full-canvas quad driven by a fragment shader. No 3D scene, no
 * models: WebGL is used purely as an image/video effects surface.
 */

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Lower resolution on small or low-memory devices; never above 1.75x. */
export function adaptiveDpr() {
  const dpr = window.devicePixelRatio || 1;
  const small = window.innerWidth < 900;
  const lowMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (small || (lowMem && lowMem <= 4)) return Math.min(dpr, 1.25);
  return Math.min(dpr, 1.75);
}

export type ShaderPlane = ReturnType<typeof createShaderPlane>;

export function createShaderPlane(opts: {
  canvas: HTMLCanvasElement;
  fragmentShader: string;
  uniforms: Record<string, THREE.IUniform>;
  alpha?: boolean;
}) {
  const { canvas, fragmentShader, uniforms, alpha = true } = opts;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha,
    antialias: false,
    premultipliedAlpha: alpha,
    powerPreference: "high-performance",
  });
  // Textures are sampled raw and written raw, so the shader sees the same
  // values as the offline-graded JPEGs.
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    transparent: alpha,
    uniforms: {
      uRes: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      ...uniforms,
    },
  });
  const geometry = new THREE.PlaneGeometry(2, 2);
  scene.add(new THREE.Mesh(geometry, material));

  let lastW = 0;
  let lastH = 0;
  let lastDpr = 0;
  const resize = () => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    const dpr = adaptiveDpr();
    if (w === lastW && h === lastH && dpr === lastDpr) return;
    lastW = w;
    lastH = h;
    lastDpr = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    (material.uniforms.uRes.value as THREE.Vector2).set(w * dpr, h * dpr);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    renderer,
    material,
    uniforms: material.uniforms,
    render: () => renderer.render(scene, camera),
    dispose: () => {
      ro.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}

const loader = typeof window !== "undefined" ? new THREE.TextureLoader() : null;
type ImageTexture = THREE.Texture<HTMLImageElement>;
const cache = new Map<string, Promise<ImageTexture>>();

export function loadTexture(url: string): Promise<ImageTexture> {
  if (!loader) return Promise.reject(new Error("no window"));
  let p = cache.get(url);
  if (!p) {
    p = new Promise<ImageTexture>((resolve, reject) => {
      loader.load(
        url,
        (t) => {
          t.colorSpace = THREE.NoColorSpace;
          t.minFilter = THREE.LinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.generateMipmaps = false;
          // Decode off the main thread before texImage2D uploads the bitmap.
          const img = t.image as HTMLImageElement | undefined;
          if (img?.decode) img.decode().catch(() => {}).finally(() => resolve(t));
          else resolve(t);
        },
        undefined,
        reject,
      );
    });
    cache.set(url, p);
  }
  return p;
}

/** Frees a texture's GPU memory and forgets it (it reloads if asked again). */
export function releaseTexture(url: string) {
  const p = cache.get(url);
  if (!p) return;
  cache.delete(url);
  p.then((t) => t.dispose()).catch(() => {});
}

/* ─────────────────────── Shared GLSL ─────────────────────── */

export const GLSL_COMMON = /* glsl */ `
  // cover-fit a texture of size tex into a viewport of size res
  vec2 coverUv(vec2 uv, vec2 res, vec2 tex) {
    float rs = res.x / res.y;
    float rt = tex.x / tex.y;
    vec2 s = rs < rt ? vec2(rs / rt, 1.0) : vec2(1.0, rt / rs);
    return (uv - 0.5) * s + 0.5;
  }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  // Ashima simplex noise (MIT)
  vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m; m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  // Same gradient-map grade as the offline photo pipeline:
  // forest shadows, khaki mids, linen highlights.
  vec3 spaGrade(vec3 c, float amt) {
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 sh = vec3(0.059, 0.141, 0.098);
    vec3 mi = vec3(0.541, 0.459, 0.325);
    vec3 hi = vec3(0.953, 0.910, 0.831);
    vec3 duo = l < 0.5 ? mix(sh, mi, l / 0.5) : mix(mi, hi, (l - 0.5) / 0.5);
    vec3 sat = vec3(l) + (c - vec3(l)) * 0.85;
    vec3 o = mix(sat, duo, amt);
    o = o + 0.12 * (o - 0.5) * (1.0 - abs(2.0 * o - 1.0));
    return clamp(o, 0.0, 1.0);
  }
`;
