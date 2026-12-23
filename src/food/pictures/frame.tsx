import { type ReactNode, useId } from "react";
import type { Entry } from "@/food/entries";
import { caloriesOf, type Kind, type Layer, layersOf, piecesOf } from "./math";

export type Day = { entries: Entry[]; goal: number };

export const outline = { stroke: "var(--edge)", strokeWidth: 1.5 };
export const waiting = {
  fill: "none",
  stroke: "var(--ink)",
  strokeOpacity: 0.5,
  strokeDasharray: "6 7",
};

export const Dot = (props: {
  x: number;
  y: number;
  r: number;
  fill: string;
}) => <circle cx={props.x} cy={props.y} r={props.r} fill={props.fill} />;

export const times = <T,>(count: number, make: (index: number) => T) =>
  Array.from({ length: count }, (_, index) => make(index));

/** The drawing around the food. The top is a dashed outline until the goal is reached. */
export function Frame(props: {
  day: Day;
  name: string;
  children: ReactNode; // the food itself
  behind?: ReactNode;
  inside?: string; // only draws the food inside this path
  top?: string;
  topFill?: string;
  finish?: ReactNode; // added to the top at the goal
  front?: ReactNode;
}) {
  const { day, name, children, behind, inside, top, topFill, finish, front } =
    props;
  const clip = useId();
  const count = day.entries.length;
  const calories = caloriesOf(day.entries);
  const done = calories >= day.goal;
  const percent = Math.round((calories / day.goal) * 100);

  return (
    <svg
      className="food-art"
      viewBox="0 -8 400 308"
      role="img"
      aria-label={`${name} with ${count} ${count === 1 ? "food" : "foods"}, ${percent}% of your goal`}
    >
      {behind}
      {inside && (
        <clipPath id={clip}>
          <path d={inside} />
        </clipPath>
      )}
      <g clipPath={inside && `url(#${clip})`}>
        <g className="stack">{children}</g>
      </g>
      {done ? (
        <g className="finish" data-done>
          {top && <path d={top} fill={topFill} />}
          {finish}
        </g>
      ) : (
        top && (
          <path
            d={top}
            fill="none"
            stroke="var(--ink)"
            strokeWidth="2"
            strokeDasharray="6 7"
          />
        )
      )}
      {front}
    </svg>
  );
}

/** Foods that stack: each one is a layer as high as its calories. */
export const Layers = (props: {
  day: Day;
  draw: (layer: Layer, index: number) => ReactNode;
}) =>
  layersOf(props.day.entries, props.day.goal).map((layer, index) => (
    <g
      key={layer.id}
      className="layer"
      data-id={layer.id}
      data-y={layer.y}
      data-height={layer.height}
    >
      <title>{layer.name}</title>
      {props.draw(layer, index)}
    </g>
  ));

/** Foods made of pieces: `count` of them are a full day. */
export function Pieces(props: {
  day: Day;
  count: number;
  at: (index: number) => string;
  draw: (kind: Kind, index: number) => ReactNode;
  empty?: ReactNode;
}) {
  const { day, count, at, draw, empty } = props;
  const pieces = piecesOf(day.entries, day.goal, count);
  return times(count, (index) => {
    const piece = pieces[index];
    if (!piece && !empty) return null;
    return (
      <g key={index} transform={at(index)}>
        {piece ? (
          <g className="piece">
            <title>{piece.name}</title>
            <g
              transform={`scale(${Math.max(0.4, Math.sqrt(piece.part)).toFixed(2)})`}
            >
              {draw(piece.kind, index)}
            </g>
          </g>
        ) : (
          empty
        )}
      </g>
    );
  });
}
