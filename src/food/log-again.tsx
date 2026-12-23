"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { couldNotSave } from "@/could-not-save";
import { localDate } from "@/dates";
import { logAgainAction } from "./actions";
import type { Meal } from "./entries";

/** On a past day, adds this meal (or the whole day) to today and opens today. */
export function LogAgain({ date, meal }: { date: string; meal?: Meal }) {
  const router = useRouter();
  // Only the browser knows what day it is for this person.
  const today = useSyncExternalStore(
    () => () => {},
    () => localDate(),
    () => null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  if (!today || date >= today) return null;

  async function logAgain() {
    setBusy(true); // until today opens, so a second press can't log it twice
    setError(undefined);
    const to = localDate();
    const result = await logAgainAction(date, to, meal).catch(couldNotSave);
    if (!result.error) return router.push(`/?date=${to}#day`);
    setBusy(false);
    setError(result.error);
  }

  return (
    <>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={logAgain}
        aria-label={meal && `Log ${meal} again today`}
      >
        {meal ? "Log again today" : "Copy this day to today"}
      </button>
      <span role="alert">{error}</span>
    </>
  );
}
