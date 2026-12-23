"use client";

import { useOptimistic, useState, useTransition } from "react";
import { couldNotSave } from "@/could-not-save";
import { addWaterAction } from "./actions";
import { glassMl, liters } from "./liters";

export function WaterBar(props: { date: string; ml: number; goal: number }) {
  const { date, ml, goal } = props;
  const [shown, change] = useOptimistic(ml, (now, by: number) =>
    Math.max(0, now + by),
  );
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();

  const add = (by: number) =>
    startTransition(async () => {
      change(by);
      const result = await addWaterAction(date, by).catch(couldNotSave);
      setError(result.error);
    });

  return (
    <>
      <div className="meter-top" role="status">
        <h2>Water</h2>
        <span>
          {liters(shown)} of {liters(goal)} liters
        </span>
      </div>
      <div className="bar" data-move="wipe">
        <i
          style={{
            width: `${Math.min(100, (shown / goal) * 100)}%`,
            background: "var(--lunch)",
          }}
        />
      </div>
      <p className="under-bar">
        {shown / glassMl} of {goal / glassMl} glasses, {glassMl} ml each
      </p>
      <div className="buttons">
        <button type="button" className="button" onClick={() => add(glassMl)}>
          Add a glass
        </button>
        <button
          type="button"
          className="button"
          disabled={shown === 0}
          onClick={() => add(-glassMl)}
        >
          Undo
        </button>
      </div>
      <p role="alert">{error}</p>
    </>
  );
}
