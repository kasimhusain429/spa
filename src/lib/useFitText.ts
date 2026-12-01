"use client";

import { useEffect, type RefObject } from "react";

/** Scales a single-line element's font-size so it exactly fills its parent's width. */
export function useFitText(ref: RefObject<HTMLElement | null>, max = Infinity) {
  useEffect(() => {
    const el = ref.current;
    if (!el?.parentElement) return;
    const parent = el.parentElement;
    const fit = () => {
      el.style.fontSize = "100px";
      const w = el.scrollWidth;
      const target = parent.clientWidth - parseFloat(getComputedStyle(parent).paddingLeft) - parseFloat(getComputedStyle(parent).paddingRight);
      if (w > 0) el.style.fontSize = `${Math.min(max, (100 * target) / w)}px`;
    };
    fit();
    document.fonts.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [ref, max]);
}
