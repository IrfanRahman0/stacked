"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { couldNotSave } from "@/could-not-save";
import { addMealAction } from "./actions";
import type { Meal } from "./entries";
import { type MealPart, pickServing } from "./meal-text";
import type { Food } from "./usda";

const fullName = ({ name, brand }: Food) =>
  brand ? `${name} (${brand})` : name;

/** The foods found in a typed meal, to check and change before saving them. */
export function MealForm(props: {
  found: { part: MealPart; foods: Food[] }[];
  date: string;
  meal: Meal;
}) {
  const { found, date, meal } = props;
  const start = () =>
    found.map(({ part, foods }, id) => ({
      id,
      part,
      foods,
      food: 0,
      ...pickServing(foods[0].servings, part),
    }));
  const router = useRouter();
  const [rows, setRows] = useState(start);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const change = (id: number, values: Partial<(typeof rows)[number]>) =>
    setRows(rows.map((row) => (row.id === id ? { ...row, ...values } : row)));

  function add(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const result = await addMealAction(
        rows.map(({ foods, food, serving, quantity }) => ({
          date,
          meal,
          name: fullName(foods[food]).slice(0, 300),
          serving: foods[food].servings[serving].label.slice(0, 300),
          quantity,
          ...foods[food].servings[serving].nutrition,
        })),
      ).catch(couldNotSave);
      if (result.error) return setError(result.error);
      setRows(start()); // Next keeps this page
      router.push(`/?date=${date}#day`);
    });
  }

  return (
    <form onSubmit={add} className="typed-meal">
      <p>Check each food, then add them together.</p>
      <ul>
        {rows.map((row) => {
          const { id, part, foods, food, serving, quantity, exact } = row;
          const { servings } = foods[food];
          return (
            <li key={id}>
              <select
                className="wide"
                value={food}
                aria-label={`Food for ${part.name}`}
                onChange={(event) => {
                  const food = Number(event.target.value);
                  change(id, {
                    food,
                    ...pickServing(foods[food].servings, part),
                  });
                }}
              >
                {foods.map((food, index) => (
                  <option key={index} value={index}>
                    {fullName(food)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max="10000"
                step="any"
                required
                value={quantity}
                aria-label={`Amount of ${part.name}`}
                onChange={(event) =>
                  change(id, { quantity: event.target.value, exact: true })
                }
              />
              <select
                value={serving}
                aria-label={`Serving of ${part.name}`}
                onChange={(event) =>
                  change(id, {
                    serving: Number(event.target.value),
                    exact: true,
                  })
                }
              >
                {servings.map(({ label }, index) => (
                  <option key={index} value={index}>
                    {label}
                  </option>
                ))}
              </select>
              <span>
                {Math.round(
                  servings[serving].nutrition.calories * Number(quantity),
                ).toLocaleString("en-US")}{" "}
                calories
              </span>
              <button
                type="button"
                className="button"
                aria-label={`Remove ${part.name}`}
                onClick={() => setRows(rows.filter((row) => row.id !== id))}
              >
                Remove
              </button>
              {!exact && (
                <p className="wide">
                  This food has no “{part.unit}” size, so check the amount.
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {rows.length > 0 && (
        <button className="bubble" disabled={pending}>
          {pending
            ? "Adding…"
            : `Add ${rows.length} ${rows.length === 1 ? "food" : "foods"}`}
        </button>
      )}
      <p role="alert">{error}</p>
    </form>
  );
}
