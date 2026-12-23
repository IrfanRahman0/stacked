"use client";

import { useRouter } from "next/navigation";
import { useActionState, useId, useRef } from "react";
import { couldNotSave } from "@/could-not-save";
import { deleteCustomFoodAction, saveCustomFoodAction } from "./actions";
import type { CustomFood } from "./custom-foods";
import type { Meal } from "./entries";

const grams = { type: "number", max: 1000, placeholder: "0" };
const fields = [
  { name: "name", label: "Name", maxLength: 300, required: true },
  { name: "serving", label: "One serving is", maxLength: 300, required: true },
  {
    name: "calories",
    label: "Calories",
    type: "number",
    max: 10_000,
    required: true,
  },
  { name: "protein", label: "Protein (g)", ...grams },
  { name: "carbs", label: "Carbs (g)", ...grams },
  { name: "fat", label: "Fat (g)", ...grams },
] as const;

/** Adds a food of the user's own, or edits `food`. */
export function OwnFoodForm(props: {
  food?: CustomFood;
  query?: string;
  date: string;
  meal: Meal;
}) {
  const { food, query = "", date, meal } = props;
  const router = useRouter();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(
    async (
      _previous: { error?: string; typed?: Record<string, unknown> },
      data: FormData,
    ) => {
      const { do: what, ...typed } = Object.fromEntries(data);
      const { error } = await (
        food && what === "delete"
          ? deleteCustomFoodAction(food.id)
          : saveCustomFoodAction(typed, food?.id)
      ).catch(couldNotSave);
      if (error) return { error, typed };
      const details = form.current?.closest("details");
      if (details) details.open = false;
      document.getElementById("own-foods")?.focus();
      if (!food) {
        // The new food may not match the search, so show all of them.
        if (query) router.push(`/add?date=${date}&meal=${meal}`);
        else router.refresh();
      }
      return {};
    },
    {},
  );
  const start: Partial<Record<string, unknown>> = state.typed ??
    food ?? { name: query, serving: "1 serving" };

  return (
    <form ref={form} action={action} className="own-food">
      {fields.map(({ name, label, ...input }) => (
        <p key={name}>
          <label htmlFor={id + name}>{label}</label>
          <input
            id={id + name}
            name={name}
            min={0}
            step="any"
            inputMode={"max" in input ? "decimal" : undefined}
            defaultValue={String(start[name] ?? "")}
            {...input}
          />
        </p>
      ))}
      <p className="wide">
        Don&apos;t know the protein, carbs or fat? Leave them empty and they
        count as 0.
      </p>
      <p className="wide buttons">
        <button className="bubble" disabled={pending}>
          {pending ? "Saving…" : food ? "Save changes" : "Save food"}
        </button>
        {food && (
          <button
            className="button"
            name="do"
            value="delete"
            formNoValidate
            disabled={pending}
            aria-label={`Delete ${food.name}`}
          >
            Delete
          </button>
        )}
      </p>
      <p className="wide" role="alert">
        {state.error}
      </p>
    </form>
  );
}
