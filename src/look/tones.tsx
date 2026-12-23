"use client";

import { useEffect } from "react";

/** Gives the whole page the colors of the section in the middle of the screen. */
export function Tones() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (sections) => {
        for (const { isIntersecting, target } of sections)
          if (isIntersecting)
            document.body.dataset.tone = (target as HTMLElement).dataset.colors;
      },
      { rootMargin: "-55% 0px -45% 0px" },
    );
    for (const section of document.querySelectorAll("[data-colors]"))
      observer.observe(section);
    return () => {
      observer.disconnect();
      delete document.body.dataset.tone;
    };
  }, []);
  return null;
}
