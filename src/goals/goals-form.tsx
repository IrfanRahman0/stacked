"use client";

import { type FormEvent, useState, useTransition } from "react";
import { couldNotSave } from "@/could-not-save";
import { glassMl, liters } from "@/water/liters";
import { saveGoalsAction } from "./actions";
import type { Goals } from "./goals";

export function GoalsForm(props: {
  date: string;
  goals: Goals;
  saved: boolean; // false while these are only the starting goals
}) {
  const { date, goals, saved } = props;
  const [calories, setCalories] = useState(goals.calories);
  const [waterMl, setWaterMl] = useState(goals.waterMl);
  const [pounds, setPounds] = useState(String(goals.pounds ?? ""));
  const [message, setMessage] = useState<{ error?: string }>();
  const [pending, startTransition] = useTransition();

  function save(event: FormEvent) {
    event.preventDefault();
    setMessage(undefined);
    startTransition(async () => {
      const input = { calories, waterMl, pounds };
      setMessage(await saveGoalsAction(date, input).catch(couldNotSave));
    });
  }

  return (
    <form
      className="goals"
      onSubmit={save}
      onChange={() => setMessage(undefined)}
    >
      {!saved && <p>Starting goals. Change them to yours.</p>}
      <div>
        <label htmlFor="goal-calories">Calories a day</label>
        <output htmlFor="goal-calories">
          {calories.toLocaleString("en-US")}
        </output>
        <input
          id="goal-calories"
          type="range"
          data-move="wipe"
          min="1200"
          max="5000"
          step="50"
          value={calories}
          onChange={(event) => setCalories(Number(event.target.value))}
        />
      </div>
      <div>
        <label htmlFor="goal-water">Water a day</label>
        <output htmlFor="goal-water">
          {liters(waterMl)} liters, {waterMl / glassMl} glasses
        </output>
        <input
          id="goal-water"
          type="range"
          data-move="wipe"
          min="1000"
          max="4000"
          step={glassMl}
          value={waterMl}
          aria-valuetext={`${liters(waterMl)} liters`}
          onChange={(event) => setWaterMl(Number(event.target.value))}
        />
      </div>
      <div>
        <label htmlFor="goal-pounds">Goal weight in pounds (optional)</label>
        <input
          id="goal-pounds"
          type="number"
          inputMode="decimal"
          min="0.1"
          max="1500"
          step="0.1"
          value={pounds}
          onChange={(event) => setPounds(event.target.value)}
        />
      </div>
      <div>
        <button className="button" disabled={pending}>
          {pending ? "Saving…" : "Save goals"}
        </button>
        <span role="status">
          {message && !message.error && "Saved, from this week on."}
        </span>
        <p role="alert">{message?.error}</p>
      </div>
    </form>
  );
}
