"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import type { Meal } from "./entries";
import { MealIcon, mealIcons } from "./meal-icon";

const shapes: Record<Meal, string> = {
  breakfast: "M50 0a50 50 0 1 0 0 100a50 50 0 1 0 0-100Z",
  lunch: "M0 100V50a50 50 0 0 1 100 0V100Z",
  dinner: "M0 100A100 100 0 0 1 100 0A100 100 0 0 1 0 100Z",
  snacks: "M50 0L100 50L50 100L0 50Z",
};

/** The big "Add food" button. The four meals open in a ring around it. */
export function AddRing({ date }: { date: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  // Next keeps the page when you leave it, so an open window would still be there.
  useLayoutEffect(() => {
    const window = dialog.current;
    return () => window?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        className="add-food"
        onClick={() => dialog.current?.showModal()}
      >
        Add food
      </button>
      <dialog
        ref={dialog}
        aria-label="Add food"
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <div className="meal-ring">
          {(Object.keys(mealIcons) as Meal[]).map((meal) => (
            <Link
              key={meal}
              href={`/add?date=${date}&meal=${meal}`}
              className={meal}
              onClick={close}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <path d={shapes[meal]} fill={`var(--${meal})`} />
              </svg>
              <span>
                <MealIcon meal={meal} />
                {meal}
              </span>
            </Link>
          ))}
          <button type="button" className="close" onClick={close}>
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
