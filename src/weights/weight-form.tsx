"use client";

import { useActionState } from "react";
import { couldNotSave } from "@/could-not-save";
import { localDate } from "@/dates";
import { saveWeightAction } from "./actions";

export function WeightForm() {
  const [state, action, pending] = useActionState(
    async (_previous: { error?: string; pounds?: string }, form: FormData) => {
      form.set("date", localDate());
      const { error } = await saveWeightAction(form).catch(couldNotSave);
      // Forms empty themselves after submitting, so put the number back.
      return error ? { error, pounds: String(form.get("pounds")) } : {};
    },
    {},
  );

  return (
    <form className="weight-form" action={action}>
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
      <button className="button" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
      <p id="weight-error" role="alert">
        {state.error}
      </p>
    </form>
  );
}
