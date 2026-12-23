import { and, desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { customFoods } from "@/db/schema";
import { isId, isShortText, parseNumber } from "./entries";
import { type Nutrition, simplify } from "./usda";

/** The nutrition is for one serving. */
export type NewCustomFood = { name: string; serving: string } & Nutrition;
export type CustomFood = NewCustomFood & { id: string };

/** Checks what the browser sent. Returns null if any part is not usable. */
export function parseCustomFood(input: unknown): NewCustomFood | null {
  if (typeof input !== "object" || input === null) return null;
  const { name, serving, ...raw } = input as Record<string, unknown>;
  const calories = parseNumber(raw.calories, 10_000);
  // People often only know the calories, so the rest may be left empty.
  const [protein, carbs, fat] = [raw.protein, raw.carbs, raw.fat].map((grams) =>
    parseNumber(grams === "" ? 0 : grams, 1000),
  );
  if (
    !isShortText(name) ||
    !isShortText(serving) ||
    calories === null ||
    protein === null ||
    carbs === null ||
    fat === null
  )
    return null;
  return {
    name: name.trim(),
    serving: serving.trim(),
    calories,
    protein,
    carbs,
    fat,
  };
}

/** Adds a food, or changes the user's own food when given its id. */
export async function saveCustomFood(
  db: Db,
  userId: string,
  food: NewCustomFood,
  id?: string,
) {
  if (id === undefined)
    await db.insert(customFoods).values({ ...food, userId });
  else if (isId(id))
    await db.update(customFoods).set(food).where(ownFood(userId, id));
}

export async function deleteCustomFood(db: Db, userId: string, id: string) {
  if (isId(id)) await db.delete(customFoods).where(ownFood(userId, id));
}

/** Newest first. With a query, only foods whose name holds every word of it. */
export async function listCustomFoods(
  db: Db,
  userId: string,
  query = "",
): Promise<CustomFood[]> {
  const foods = await db
    .select({
      id: customFoods.id,
      name: customFoods.name,
      serving: customFoods.serving,
      calories: customFoods.calories,
      protein: customFoods.protein,
      carbs: customFoods.carbs,
      fat: customFoods.fat,
    })
    .from(customFoods)
    .where(eq(customFoods.userId, userId))
    .orderBy(desc(customFoods.createdAt), desc(customFoods.id));
  const typed = query.trim().toLowerCase();
  if (!typed) return foods;
  const words = simplify(typed).split(" ").filter(Boolean);
  return foods.filter(({ name }) => {
    if (name.toLowerCase().includes(typed)) return true;
    const inName = simplify(name).split(" ");
    return (
      words.length > 0 &&
      words.every((word) => inName.some((part) => part.startsWith(word)))
    );
  });
}

/** Matching the user too is what stops people changing each other's foods. */
const ownFood = (userId: string, id: string) =>
  and(eq(customFoods.id, id), eq(customFoods.userId, userId));
