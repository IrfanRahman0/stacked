import { connection } from "next/server";
import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { allowVisitor } from "@/limits";
import { listCustomFoods } from "./custom-foods";
import type { Meal } from "./entries";
import { MealForm } from "./meal-form";
import type { MealPart } from "./meal-text";
import { TooManySearches } from "./search-results";
import { type Food, searchFoods, simplify } from "./usda";

/** Finds every food in a typed meal, for the user to check. */
export async function MealResults(props: {
  parts: MealPart[];
  date: string;
  meal: Meal;
}) {
  const { parts, date, meal } = props;
  await connection(); // only search for a real visit, never ahead of time
  // Every food in the meal is a search of its own.
  if (!(await allowVisitor("search", parts.length))) return <TooManySearches />;
  const user = await getCurrentUser();
  const own = user ? await listCustomFoods(await getDb(), user.id) : [];
  const found = await Promise.all(
    parts.map(async (part) => {
      const result = await searchFoods(part.name);
      const mine: Food[] = own
        .filter(({ name }) => simplify(name) === simplify(part.name))
        .map(({ id, name, serving, ...nutrition }) => ({
          id,
          name,
          brand: null,
          servings: [{ label: serving, nutrition }],
        }));
      return {
        part,
        failed: !result.ok,
        foods: [...mine, ...(result.ok ? result.foods : [])].slice(0, 10),
      };
    }),
  );
  if (found.some(({ failed, foods }) => failed && foods.length === 0))
    return (
      <p role="alert">
        Food search isn&apos;t available right now. Your log still works.
      </p>
    );
  const missing = found.filter(({ foods }) => foods.length === 0);
  const rows = found.filter(({ foods }) => foods.length > 0);
  return (
    <>
      {missing.map(({ part }, index) => (
        <p key={index} role="status">
          {`Nothing found for “${part.name}”. Search for it by itself to add your own.`}
        </p>
      ))}
      {rows.length > 0 && <MealForm found={rows} date={date} meal={meal} />}
    </>
  );
}
