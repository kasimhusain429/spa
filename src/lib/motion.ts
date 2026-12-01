/**
 * Which kind of motion a device can show without judder.
 *
 * Scroll-linked ("scrub") animation is only smooth when scrolling and the
 * animation are computed on the same frame. With a mouse or trackpad, Lenis
 * drives the scroll from requestAnimationFrame, so they are. On touch
 * screens the browser scrolls natively on the compositor thread while GSAP
 * repositions elements from the main thread a frame or more later, so every
 * scrubbed element wobbles against the page. Touch devices therefore get
 * time-based entrance animations instead of scroll-linked ones.
 */
export const MOTION = {
  /** Mouse/trackpad, motion allowed: full scroll-linked choreography. */
  scrollLinked: "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  /** Touch (or no hover), motion allowed: entrance animations only. */
  entranceOnly:
    "(hover: none) and (prefers-reduced-motion: no-preference), (pointer: coarse) and (prefers-reduced-motion: no-preference)",
} as const;
