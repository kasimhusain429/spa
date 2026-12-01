"use client";

import { useEffect, useLayoutEffect, type DependencyList, type RefObject } from "react";
import { gsap, registerGsap } from "./gsap";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Scoped GSAP context: every tween/ScrollTrigger created inside `setup`
 * is reverted when the component unmounts or deps change.
 */
export function useGsap(
  setup: (ctx: gsap.Context) => void | (() => void),
  scope: RefObject<HTMLElement | null>,
  deps: DependencyList = [],
) {
  useIsoLayoutEffect(() => {
    registerGsap();
    let cleanup: void | (() => void);
    const ctx = gsap.context((self) => {
      cleanup = setup(self);
    }, scope.current ?? undefined);
    return () => {
      cleanup?.();
      ctx.revert();
    };
  }, deps);
}
