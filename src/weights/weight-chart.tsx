"use client";

import { useState } from "react";
import { formatDate } from "@/dates";
import type { Weight } from "./weights";

const width = 800;
const height = 240;
const days = (date: string) => Date.parse(date) / 86_400_000;

export function WeightChart(props: { weights: Weight[]; goal: number | null }) {
  const { weights, goal } = props;
  const [chosen, setChosen] = useState(weights.length - 1);

  const first = days(weights[0].date);
  const span = days(weights[weights.length - 1].date) - first;
  const pounds = [...weights.map((weight) => weight.pounds), goal ?? []].flat();
  const low = Math.min(...pounds) - 1;
  const high = Math.max(...pounds) + 1;
  const x = (date: string) =>
    span ? ((days(date) - first) / span) * width : width / 2;
  const y = (value: number) =>
    Number((height - ((value - low) / (high - low)) * height).toFixed(1));

  const shown = weights[chosen];
  const day = formatDate(shown.date);
  return (
    <>
      <p data-move="arrive">
        <b className="big" data-count>
          {`${shown.pounds} lb`}
        </b>
        {day}
        {goal !== null &&
          `. ${Math.abs(shown.pounds - goal).toFixed(1)} lb from your goal of ${goal} lb`}
      </p>
      <div className="weight" data-move="draw">
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          {goal !== null && (
            <line
              x2={width}
              y1={y(goal)}
              y2={y(goal)}
              strokeWidth="2"
              strokeDasharray="7 7"
            />
          )}
          {weights.length > 1 && (
            <polyline
              pathLength="1"
              points={weights
                .map(({ date, pounds }) => `${x(date)},${y(pounds)}`)
                .join(" ")}
              fill="none"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          )}
          <circle
            cx={x(shown.date)}
            cy={y(shown.pounds)}
            r="13"
            fill="var(--accent)"
            strokeWidth="3"
          />
        </svg>
        {weights.length > 1 && (
          <input
            type="range"
            aria-label="Choose a day"
            aria-valuetext={`${day}, ${shown.pounds} lb`}
            min="0"
            max={weights.length - 1}
            value={chosen}
            onChange={(event) => setChosen(Number(event.target.value))}
          />
        )}
      </div>
      <p className="note">
        {weights.length > 1 && "Move the slider to see any day. "}
        {goal !== null && "Dashed line: your goal."}
      </p>
    </>
  );
}
