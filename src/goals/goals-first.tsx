"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { GoalsForm } from "./goals-form";
import type { Goals } from "./goals";

/** Asks a new person for their goals, once. */
export function GoalsFirst(props: {
  date: string;
  goals: Goals;
  loggedIn: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const window = dialog.current!;
    try {
      if (!localStorage.getItem("goals-asked")) {
        localStorage.setItem("goals-asked", "yes");
        window.showModal();
        window.focus(); // not the first slider, which would get a thick outline
      }
    } catch {
      // Without storage it would ask on every visit, so it never does.
    }
    // Next keeps the page when you leave it, so close it on the way out.
    return () => window.close();
  }, []);

  return (
    <dialog ref={dialog} tabIndex={-1} aria-labelledby="goals-first">
      <div className="pick">
        <h2 id="goals-first">Set your goals</h2>
        <p>Your day is measured against these. Change them any time.</p>
        <GoalsForm date={props.date} goals={props.goals} saved />
        <p className="choices">
          <button
            type="button"
            className="button"
            onClick={() => dialog.current?.close()}
          >
            Use {props.goals.calories.toLocaleString("en-US")} for now
          </button>
          {!props.loggedIn && (
            <Link className="button" href="/login">
              Log in
            </Link>
          )}
        </p>
      </div>
    </dialog>
  );
}
