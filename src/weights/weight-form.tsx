"use client";

import { useActionState } from "react";
import { saveWeightAction } from "./actions";
import { localDate } from "./local-date";

export function WeightForm() {
  const [state, action, pending] = useActionState(
    async (_previous: { error?: string; pounds?: string }, form: FormData) => {
      form.set("date", localDate());
      const { error } = await saveWeightAction(form).catch(() => ({
        error: "Couldn't save. Check that the site is running, then try again.",
      }));
      // Forms empty themselves after submitting, so put the number back.
      return error ? { error, pounds: String(form.get("pounds")) } : {};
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
        defaultValue={state.pounds}
        aria-describedby="weight-error"
      />
      <button disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <p id="weight-error" role="alert">
        {state.error}
      </p>
    </form>
  );
}
