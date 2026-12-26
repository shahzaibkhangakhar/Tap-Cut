"use client";

import { useEffect, useState, type RefObject } from "react";

/** Pauses a canvas while it is off screen and follows the reduced-motion setting. */
export function useStage(ref: RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(true);
  const [motion, setMotion] = useState(true);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!query.matches);
    update();
    query.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "80px" });
    if (ref.current) observer.observe(ref.current);
    return () => {
      query.removeEventListener("change", update);
      observer.disconnect();
    };
  }, [ref]);

  return { visible, motion };
}
