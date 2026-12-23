import { connection } from "next/server";
import { AddFoodForm } from "./add-food-form";
import type { Meal } from "./entries";
import { allowVisitor } from "@/limits";
import { searchFoods } from "./usda";

export const TooManySearches = () => (
  <p role="alert">
    That&apos;s a lot of searches. Try again in an hour. Your saved and recent
    foods still work.
  </p>
);

export async function SearchResults(props: {
  query: string;
  date: string;
  meal: Meal;
}) {
  const { query, date, meal } = props;
  await connection(); // only search for a real visit, never ahead of time
  if (!(await allowVisitor("search"))) return <TooManySearches />;
  const result = await searchFoods(query);
  if (!result.ok)
    return (
      <p role="alert">
        Food search isn&apos;t available right now. Your log still works.
      </p>
    );
  if (result.foods.length === 0)
    return (
      <p role="status">{`No foods found for “${query}”. You can add your own above.`}</p>
    );
  return (
    <ul className="results">
      {result.foods.map((food) => (
        <AddFoodForm key={food.id} food={food} date={date} meal={meal} />
      ))}
    </ul>
  );
}
