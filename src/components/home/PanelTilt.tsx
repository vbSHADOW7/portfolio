"use client";

import { useEffect } from "react";

/**
 * Selected work: each project panel leans towards the cursor (up to 8°) and the
 * diagram inside lifts off the panel. Mouse only; nothing for touch or reduced
 * motion. Writes transforms directly, eased with a light spring, so React never
 * re-renders.
 */
export function PanelTilt({ max = 8 }: { max?: number }) {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-tilt-row]"));
    const offs: (() => void)[] = [];

    for (const row of rows) {
      const panel = row.querySelector<HTMLElement>("[data-tilt]");
      if (!panel) continue;
      const st = { x: 0, y: 0, lift: 0, tx: 0, ty: 0, tl: 0, raf: 0 };
      const step = () => {
        st.raf = 0;
        const k = 0.14;
        st.x += (st.tx - st.x) * k;
        st.y += (st.ty - st.y) * k;
        st.lift += (st.tl - st.lift) * k;
        const settled =
          Math.abs(st.tx - st.x) + Math.abs(st.ty - st.y) + Math.abs(st.tl - st.lift) < 0.01;
        if (settled && st.tl === 0) {
          panel.style.transform = "";
          panel.removeAttribute("data-tilting");
          return;
        }
        panel.style.transform = `perspective(1100px) translateY(${(-4 * st.lift).toFixed(2)}px) rotateX(${st.y.toFixed(2)}deg) rotateY(${st.x.toFixed(2)}deg)`;
        if (!settled) st.raf = requestAnimationFrame(step);
      };
      const kick = () => {
        if (!st.raf) st.raf = requestAnimationFrame(step);
      };
      const move = (e: PointerEvent) => {
        if (!fine.matches || rm.matches || e.pointerType !== "mouse") return;
        const r = panel.getBoundingClientRect();
        const nx = Math.min(1, Math.max(-1, ((e.clientX - r.left) / r.width) * 2 - 1));
        const ny = Math.min(1, Math.max(-1, ((e.clientY - r.top) / r.height) * 2 - 1));
        st.tx = nx * max;
        st.ty = -ny * max;
        st.tl = 1;
        panel.setAttribute("data-tilting", "");
        kick();
      };
      const leave = () => {
        st.tx = 0;
        st.ty = 0;
        st.tl = 0;
        kick();
      };
      row.addEventListener("pointermove", move);
      row.addEventListener("pointerleave", leave);
      offs.push(() => {
        cancelAnimationFrame(st.raf);
        row.removeEventListener("pointermove", move);
        row.removeEventListener("pointerleave", leave);
        panel.style.transform = "";
      });
    }
    return () => offs.forEach((off) => off());
  }, [max]);

  return null;
}
