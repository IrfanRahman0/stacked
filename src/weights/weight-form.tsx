"use client";

import { useActionState } from "react";
import { type SaveState, saveWeightAction } from "./actions";
import { localDate } from "./local-date";

export function WeightForm() {
  const [state, action, pending] = useActionState(
    (previous: SaveState, formData: FormData) => {
      formData.set("date", localDate());
      return saveWeightAction(previous, formData);
    },
    {},
  );

  return (
    <form action={action}>
      <label htmlFor="pounds">Today&apos;s weight (pounds)</label>
      <input
        id="pounds"
        name="pounds"
        type="number"
        inputMode="decimal"
        min="0.1"
        max="1500"
        step="0.1"
        required
        aria-describedby="weight-error"
      />
      <button disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <p id="weight-error" role="alert">
        {state.error}
      </p>
    </form>
  );
}
