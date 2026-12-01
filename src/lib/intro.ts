"use client";

/**
 * Tiny pub/sub that tells sections when the preloader has handed the page
 * over, so entrance animations start in sync with the iris reveal.
 */
let done = false;
const subscribers = new Set<() => void>();

export const intro = {
  isDone: () => done,
  finish() {
    if (done) return;
    done = true;
    subscribers.forEach((fn) => fn());
    subscribers.clear();
  },
  onDone(fn: () => void) {
    if (done) {
      fn();
      return () => {};
    }
    subscribers.add(fn);
    return () => {
      subscribers.delete(fn);
    };
  },
};
