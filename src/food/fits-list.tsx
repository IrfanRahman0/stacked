"use client";

import { useState } from "react";
import { AddFoodForm } from "./add-food-form";
import type { CustomFood } from "./custom-foods";
import type { Meal } from "./entries";

/** Foods that still fit today, to add without leaving the page. */
export function FitsList(props: {
  foods: CustomFood[];
  date: string;
  meals: Meal[];
}) {
  const { foods, date, meals } = props;
  const [meal, setMeal] = useState<Meal>("snacks");
  return (
    <>
      <label className="fits-meal">
        Add to{" "}
        <select
          value={meal}
          onChange={(event) => setMeal(event.target.value as Meal)}
        >
          {meals.map((meal) => (
            <option key={meal}>{meal}</option>
          ))}
        </select>
      </label>
      <ul className="results">
        {foods.map(({ id, name, serving, ...nutrition }) => (
          <AddFoodForm
            key={id}
            food={{
              id,
              name,
              brand: null,
              servings: [{ label: serving, nutrition }],
            }}
            date={date}
            meal={meal}
          />
        ))}
      </ul>
    </>
  );
}
