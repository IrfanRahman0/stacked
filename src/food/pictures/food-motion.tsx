"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { countUp, lessMotion } from "@/look/count-up";

type Settled = {
  layers: Map<string, { y: number; height: number }>;
  pieces: number;
  tea: number;
  full: boolean;
  left: number;
};

const slide = { duration: 560, easing: "cubic-bezier(.3,0,.15,1)" };
const land = "cubic-bezier(.45,0,.9,.6)";

/**
 * Moves the picture from how it was to how it is now: new food drops in, the
 * rest slides to make room. With nothing before, it builds from the plate up.
 */
function settle(stage: Element, left: number, before?: Settled): Settled {
  const layers = [...stage.querySelectorAll<SVGElement>(".layer")];
  const pieces = [...stage.querySelectorAll(".piece")];
  const tea = stage.querySelector(".tea");
  const finish = stage.querySelector(".finish");
  const now: Settled = {
    layers: new Map(
      layers.map(({ dataset: { id, y, height } }) => [
        id!,
        { y: Number(y), height: Number(height) },
      ]),
    ),
    pieces: pieces.length,
    tea: Number(tea?.getAttribute("height") ?? 0),
    full: finish !== null,
    left,
  };
  if (lessMotion()) return now;

  let lands = 0; // when the last new layer touches down
  layers.forEach((layer, index) => {
    const { y, height } = now.layers.get(layer.dataset.id!)!;
    const old = before?.layers.get(layer.dataset.id!);
    if (old) {
      if (old.y !== y || old.height !== height)
        layer.animate(
          [
            {
              transform: `translateY(${old.y - y}px) scaleY(${old.height / height})`,
            },
            { transform: "none" },
          ],
          slide,
        );
      return;
    }
    const delay = before ? 60 : index * 130;
    lands = delay + 460;
    layer.animate(
      [
        { transform: `translateY(${-y - 10}px)`, opacity: 0, easing: land },
        { opacity: 1, offset: 0.3 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 460, delay, fill: "backwards" },
    );
  });
  if (lands)
    stage
      .querySelector(".stack")
      ?.animate(
        [
          { transform: "scaleY(1)" },
          { transform: "scaleY(.94)", offset: 0.25 },
          { transform: "scaleY(1.015)", offset: 0.62 },
          { transform: "scaleY(1)" },
        ],
        { duration: 480, delay: lands - 10, easing: "ease-out" },
      );

  const had = before?.pieces ?? 0;
  pieces.slice(had).forEach((piece, index, { length }) =>
    piece.animate(
      [
        { transform: "translateY(-90px)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      {
        duration: 500,
        delay: (index / length) * Math.min(900, length * 90),
        easing: "cubic-bezier(.3,1.2,.5,1)",
        fill: "backwards",
      },
    ),
  );
  if (tea && now.tea > 0 && before?.tea !== now.tea)
    tea.animate(
      [
        { transform: `scaleY(${(before?.tea ?? 0) / now.tea})` },
        { transform: "none" },
      ],
      { duration: 900, easing: "cubic-bezier(.3,.9,.3,1)" },
    );
  if (finish && !before?.full)
    finish.animate(
      [
        { transform: "translateY(-70px)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      {
        duration: 480,
        delay: Math.max(lands, pieces.length > had ? 900 : 0) + 100,
        easing: "cubic-bezier(.45,0,.4,1.2)",
        fill: "backwards",
      },
    );
  return now;
}

/** Holds the big picture and its number, and moves them when the food changes. */
export function FoodMotion(props: {
  picture: string;
  left: number;
  children: ReactNode;
}) {
  const { picture, left, children } = props;
  const stage = useRef<HTMLDivElement>(null);
  const settled = useRef<Settled & { picture: string }>(undefined);

  // Before the browser paints, so new food never flashes in place first.
  useLayoutEffect(() => {
    // A different picture builds from the plate up.
    const before =
      settled.current?.picture === picture ? settled.current : undefined;
    settled.current = { ...settle(stage.current!, left, before), picture };
    const number = stage.current!.querySelector("[data-left]");
    if (number && before && before.left !== left && !lessMotion())
      countUp(number, Math.abs(before.left));
  }, [picture, left, children]);

  // Builds again each time you scroll back up to it.
  useEffect(() => {
    let away = false;
    const observer = new IntersectionObserver(
      ([{ target, isIntersecting, intersectionRatio, boundingClientRect }]) => {
        // No height means the page is hidden, not scrolled past.
        if (!isIntersecting) away ||= boundingClientRect.height > 0;
        else if (away && intersectionRatio >= 0.4) {
          away = false;
          settle(target, 0);
        }
      },
      { threshold: [0, 0.4] },
    );
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="stage" ref={stage}>
      {children}
    </div>
  );
}
