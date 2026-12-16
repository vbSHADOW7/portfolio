"use client";

import { useEffect, useRef } from "react";

type Props<T extends React.ElementType> = {
  as?: T;
  /**
   * "reveal": stagger children with .r; "clip": clip-path reveal; "plain": only
   * sets data-in (the component animates itself).
   */
  mode?: "reveal" | "clip" | "plain";
  /** Root margin for the observer. */
  margin?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "as">;

/**
 * Marks its element with data-in the first time it enters the viewport. CSS in
 * globals.css does the animating; nothing re-animates on scroll back, and
 * content is fully visible without JavaScript.
 */
export function Reveal<T extends React.ElementType = "div">({
  as,
  mode = "reveal",
  margin = "0px 0px -12% 0px",
  ...rest
}: Props<T>) {
  const ref = useRef<HTMLElement>(null);
  const Tag = (as ?? "div") as React.ElementType;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.setAttribute("data-in", "");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.setAttribute("data-in", "");
            io.disconnect();
          }
        }
      },
      { rootMargin: margin, threshold: 0 },
    );
    // Inside a clip reveal, this element has no visible area until the clip opens,
    // so trigger together with that ancestor (e.g. a diagram drawing in as its panel opens).
    io.observe(el.parentElement?.closest("[data-clip]") ?? el);
    return () => io.disconnect();
  }, [margin]);

  const attr =
    mode === "clip" ? { "data-clip": "" } : mode === "reveal" ? { "data-reveal": "" } : {};
  // data-r marks every reveal so tests can check that all of them fire
  return <Tag ref={ref} data-r="" {...attr} {...rest} />;
}
