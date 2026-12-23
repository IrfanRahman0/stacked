"use client";

import { useActionState } from "react";
import { couldNotSave } from "@/could-not-save";
import { saveMealAction } from "./actions";
import type { Meal } from "./entries";

type State = { error?: string; name?: string; saved?: boolean };

export function SaveMeal({ date, meal }: { date: string; meal: Meal }) {
  const [state, action, pending] = useActionState(
    async (_previous: State, form: FormData): Promise<State> => {
      const name = String(form.get("name"));
      const { error } = await saveMealAction(date, meal, name).catch(
        couldNotSave,
      );
      return error ? { error, name } : { saved: true };
    },
    {},
  );

  return (
    <details>
      <summary className="button" aria-label={`Save as a meal: ${meal}`}>
        Save as a meal
      </summary>
      <form action={action}>
        <input
          name="name"
          maxLength={300}
          required
          placeholder="Name, like Usual breakfast"
          defaultValue={state.name}
          aria-label={`Name for this ${meal}`}
        />
        <button className="bubble" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <span role="status">
          {state.saved && "Saved. Find it under Add food."}
        </span>
        <span role="alert">{state.error}</span>
      </form>
    </details>
  );
}
