"use client";

import { useEffect } from "react";
import { countUp, lessMotion } from "./count-up";

/**
 * Plays each [data-move] piece every time it scrolls into view, up or down.
 * The moves are in motion.css. Pieces are only ever hidden from here, so the
 * page still shows if this never runs.
 */
export function Motion() {
  useEffect(() => {
    if (lessMotion()) return;
    const pieces = "[data-move]";

    const arriving = new IntersectionObserver(
      (seen) =>
        seen
          .filter(
            ({ isIntersecting, target }) =>
              isIntersecting && target.getAttribute("data-motion") === "wait",
          )
          .forEach(({ target }, index) => {
            (target as HTMLElement).style.setProperty(
              "--delay",
              `${index * 90}ms`,
            );
            target.setAttribute("data-motion", "enter");
            target
              .querySelectorAll("[data-count]")
              .forEach((number) => countUp(number));
          }),
      { rootMargin: "0px 0px -14% 0px" },
    );
    // A piece that starts clipped also counts as out of view, and would restart
    // forever. So look at where it really is.
    const leaving = new IntersectionObserver(
      (seen) =>
        seen.forEach(({ target, isIntersecting, boundingClientRect: box }) => {
          if (!isIntersecting && (box.top > innerHeight || box.bottom < 0))
            target.setAttribute("data-motion", "wait");
        }),
      { rootMargin: "5% 0px" },
    );

    function watchNew() {
      for (const piece of document.querySelectorAll(
        `${pieces}:not([data-motion])`,
      )) {
        const box = piece.getBoundingClientRect();
        const away = box.top > innerHeight * 0.86 || box.bottom < 0;
        piece.setAttribute("data-motion", away ? "wait" : "shown");
        arriving.observe(piece);
        leaving.observe(piece);
      }
    }
    watchNew();
    const added = new MutationObserver(watchNew);
    added.observe(document.querySelector("main")!, {
      childList: true,
      subtree: true,
    });

    return () => {
      added.disconnect();
      arriving.disconnect();
      leaving.disconnect();
      for (const piece of document.querySelectorAll(pieces))
        piece.removeAttribute("data-motion");
    };
  }, []);
  return null;
}
