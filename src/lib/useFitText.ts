"use client";

import { useEffect, type RefObject } from "react";

/** Scales a single-line element's font-size so it exactly fills its parent's width. */
export function useFitText(ref: RefObject<HTMLElement | null>, max = Infinity) {
  useEffect(() => {
    const el = ref.current;
    if (!el?.parentElement) return;
    const parent = el.parentElement;
    let lastWidth = -1;
    const fit = (force = false) => {
      const cw = parent.clientWidth;
      if (!force && cw === lastWidth) return;
      lastWidth = cw;
      el.style.fontSize = "100px";
      const w = el.scrollWidth;
      const cs = getComputedStyle(parent);
      const target = cw - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (w > 0) el.style.fontSize = `${Math.min(max, (100 * target) / w)}px`;
    };
    fit(true);
    document.fonts.ready.then(() => fit(true));
    const ro = new ResizeObserver(() => fit(false));
    ro.observe(parent);
    return () => ro.disconnect();
  }, [ref, max]);
}
