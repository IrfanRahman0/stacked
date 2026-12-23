"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState, useTransition } from "react";
import { couldNotSave } from "@/could-not-save";
import { addEntryAction } from "./actions";
import type { Meal } from "./entries";
import type { Food, Serving } from "./usda";
import { usualQuantity } from "./what-fits";

const startAmount = ({ label }: Serving) => String(usualQuantity(label));

export function AddFoodForm(props: {
  food: Food;
  date: string;
  meal: Meal;
  children?: ReactNode;
}) {
  const { food, date, meal } = props;
  const router = useRouter();
  const [chosen, setChosen] = useState(0);
  const [quantity, setQuantity] = useState(startAmount(food.servings[0]));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const serving = food.servings[chosen];
  const name = food.brand ? `${food.name} (${food.brand})` : food.name;

  function add(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const result = await addEntryAction({
        date,
        meal,
        name: name.slice(0, 300),
        serving: serving.label.slice(0, 300),
        quantity,
        ...serving.nutrition,
      }).catch(couldNotSave);
      if (result.error) setError(result.error);
      else {
        // Next keeps this page, so the next meal would start with this amount.
        setQuantity(startAmount(serving));
        if (location.pathname === "/") {
          router.refresh();
          document.getElementById("day")?.focus();
        } else router.push(`/?date=${date}#day`);
      }
    });
  }

  return (
    <li>
      <form onSubmit={add}>
        <strong>{name}</strong>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          max="10000"
          step="any"
          required
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          aria-label={`Amount of ${name}`}
        />{" "}
        <select
          value={chosen}
          onChange={(event) => {
            const index = Number(event.target.value);
            setChosen(index);
            setQuantity(startAmount(food.servings[index]));
          }}
          aria-label={`Serving of ${name}`}
        >
          {food.servings.map(({ label }, index) => (
            <option key={index} value={index}>
              {label}
            </option>
          ))}
        </select>{" "}
        <span>
          {Math.round(
            serving.nutrition.calories * Number(quantity),
          ).toLocaleString("en-US")}{" "}
          calories
        </span>
        <button
          className="button"
          disabled={pending}
          aria-label={`Add ${name}`}
        >
          {pending ? "Adding…" : "Add"}
        </button>
        <span role="alert">{error}</span>
      </form>
      {props.children}
    </li>
  );
}
