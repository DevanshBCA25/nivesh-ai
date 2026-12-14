"use client";

import { useEffect } from "react";

/** Gives every element marked data-tilt a gentle 3D lean towards the mouse pointer. */
export default function TiltLayer() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(pointer: fine)").matches) return;
    let last: HTMLElement | null = null;
    const reset = (el: HTMLElement | null) => { if (el) { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); } };
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-tilt]") as HTMLElement | null;
      if (el !== last) { reset(last); last = el; }
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const k = r.width > 500 ? 3 : 7; // big cards lean less
      el.style.setProperty("--rx", `${(-y * k).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(x * k).toFixed(2)}deg`);
    };
    const onLeave = () => { reset(last); last = null; };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", onLeave); };
  }, []);
  return null;
}
