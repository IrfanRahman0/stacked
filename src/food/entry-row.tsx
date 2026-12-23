"use client";

import { useActionState } from "react";
import { couldNotSave } from "@/could-not-save";
import { changeQuantityAction, deleteEntryAction } from "./actions";
import type { Entry } from "./entries";

export function EntryRow({ entry }: { entry: Entry }) {
  const [state, action, pending] = useActionState(
    async (
      _previous: { error?: string; quantity?: string },
      form: FormData,
    ) => {
      const quantity = String(form.get("quantity"));
      const deleting = form.get("do") === "delete";
      const { error } = await (
        deleting
          ? deleteEntryAction(entry.id)
          : changeQuantityAction(entry.id, quantity)
      ).catch(couldNotSave);
      // This row is about to go, so move keyboard users to the day's heading.
      if (deleting && !error) document.getElementById("day")?.focus();
      return error ? { error, quantity } : {};
    },
    {},
  );
  const label = `${entry.name} from ${entry.meal}`;
  const byAmount = entry.serving === "g" || entry.serving === "ml";

  return (
    <li>
      <details>
        <summary>
          {entry.name}
          <span>
            {Math.round(entry.calories * entry.quantity).toLocaleString(
              "en-US",
            )}
          </span>
        </summary>
        <form action={action}>
          <input
            name="quantity"
            type="number"
            inputMode="decimal"
            min="0"
            max="10000"
            step="any"
            required
            defaultValue={state.quantity ?? entry.quantity}
            aria-label={`Amount of ${label}`}
          />{" "}
          {byAmount ? entry.serving : `× ${entry.serving}`}{" "}
          <button
            className="button"
            disabled={pending}
            aria-label={`Update ${label}`}
          >
            Update
          </button>{" "}
          <button
            className="button"
            name="do"
            value="delete"
            formNoValidate
            disabled={pending}
            aria-label={`Delete ${label}`}
          >
            Delete
          </button>
          <span role="alert">{state.error}</span>
        </form>
      </details>
    </li>
  );
}
