"use client";

import { useState, useTransition } from "react";
import { deleteAccountAction } from "./actions";
import { reloadHome } from "./client";

export function DeleteAccountButton({ isGuest }: { isGuest: boolean }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const what = isGuest ? "everything I saved" : "my account";

  const remove = () =>
    startTransition(async () => {
      const result = await deleteAccountAction().catch(() => ({
        error: "Nothing was deleted. Check your connection, then try again.",
      }));
      if (result.error) setError(result.error);
      else reloadHome();
    });

  if (!asking)
    return (
      <button className="button" onClick={() => setAsking(true)}>
        Delete {what}
      </button>
    );
  return (
    <div role="group" aria-label="Are you sure?">
      <p>
        This deletes your food, meals, goals, water and weight
        {!isGuest && ", and your login"}. It can&apos;t be undone.
      </p>
      <p className="choices">
        <button className="button" autoFocus onClick={() => setAsking(false)}>
          Keep it
        </button>
        <button className="button" disabled={pending} onClick={remove}>
          {pending ? "Deleting…" : "Yes, delete it"}
        </button>
      </p>
      <p role="alert">{error}</p>
    </div>
  );
}
