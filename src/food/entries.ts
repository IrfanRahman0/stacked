import { and, asc, between, desc, eq, notExists, sql } from "drizzle-orm";
import { isCalendarDate, mondayOf, shiftDate } from "@/dates";
import type { Db } from "@/db/client";
import { customFoods, foodEntries } from "@/db/schema";
import type { Nutrition } from "./usda";

export const meals = foodEntries.meal.enumValues;
export type Meal = (typeof meals)[number];

/** The nutrition is for one serving, not for the whole quantity. */
export type NewEntry = {
  date: string;
  meal: Meal;
  name: string;
  serving: string;
  quantity: number;
} & Nutrition;
export type Entry = NewEntry & { id: string };

export const isMeal = (value: unknown): value is Meal =>
  meals.includes(value as Meal);

export function parseQuantity(input: unknown): number | null {
  const quantity = parseNumber(input, 10_000);
  return quantity === 0 ? null : quantity;
}

/** Checks what the browser sent. Returns null if any part is not usable. */
export function parseEntry(input: unknown): NewEntry | null {
  if (typeof input !== "object" || input === null) return null;
  const raw = input as Record<string, unknown>;
  const quantity = parseQuantity(raw.quantity);
  const calories = parseNumber(raw.calories, 10_000);
  const protein = parseNumber(raw.protein, 1000);
  const carbs = parseNumber(raw.carbs, 1000);
  const fat = parseNumber(raw.fat, 1000);
  if (
    !isCalendarDate(raw.date) ||
    !isMeal(raw.meal) ||
    !isShortText(raw.name) ||
    !isShortText(raw.serving) ||
    quantity === null ||
    calories === null ||
    protein === null ||
    carbs === null ||
    fat === null
  )
    return null;
  const { date, meal, name, serving } = raw;
  return { date, meal, name, serving, quantity, calories, protein, carbs, fat };
}

/** A number, or text holding one, from 0 to max. */
export function parseNumber(input: unknown, max: number): number | null {
  if (typeof input === "string" ? !input.trim() : typeof input !== "number")
    return null;
  const number = Number(input);
  return number >= 0 && number <= max ? number : null;
}

export const isShortText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "" && value.length <= 300;

export async function addEntry(db: Db, userId: string, entry: NewEntry) {
  await db.insert(foodEntries).values({ ...entry, userId });
}

/** Adds foods together, so either all are saved or none. */
export async function addEntries(db: Db, userId: string, entries: NewEntry[]) {
  const now = Date.now();
  await db.insert(foodEntries).values(
    entries.map((entry, index) => ({
      ...entry,
      id: undefined, // each copy gets its own
      userId,
      createdAt: new Date(now + index), // the day is shown in this order
    })),
  );
}

/** Adds one day's foods to another day, and says how many. Replaces nothing. */
export async function copyEntries(
  db: Db,
  userId: string,
  from: string,
  to: string,
  meal?: Meal,
) {
  const entries = (await listEntries(db, userId, from)).filter(
    (entry) => !meal || entry.meal === meal,
  );
  if (entries.length === 0) return 0;
  await addEntries(
    db,
    userId,
    entries.map((entry) => ({ ...entry, date: to })),
  );
  return entries.length;
}

export function listEntries(
  db: Db,
  userId: string,
  date: string,
): Promise<Entry[]> {
  return db
    .select({
      id: foodEntries.id,
      date: foodEntries.date,
      meal: foodEntries.meal,
      name: foodEntries.name,
      serving: foodEntries.serving,
      quantity: foodEntries.quantity,
      calories: foodEntries.calories,
      protein: foodEntries.protein,
      carbs: foodEntries.carbs,
      fat: foodEntries.fat,
    })
    .from(foodEntries)
    .where(and(eq(foodEntries.userId, userId), eq(foodEntries.date, date)))
    .orderBy(asc(foodEntries.createdAt), asc(foodEntries.id));
}

/** The last foods this user logged, each once. Saved foods have their own list. */
export async function listRecentFoods(db: Db, userId: string, limit = 5) {
  const { name, serving, calories, protein, carbs, fat, createdAt } =
    foodEntries;
  const latest = db
    .selectDistinctOn([name, serving], {
      name,
      serving,
      calories,
      protein,
      carbs,
      fat,
      createdAt,
    })
    .from(foodEntries)
    .where(
      and(
        eq(foodEntries.userId, userId),
        notExists(
          db
            .select()
            .from(customFoods)
            .where(
              and(
                eq(customFoods.userId, userId),
                eq(customFoods.name, name),
                eq(customFoods.serving, serving),
              ),
            ),
        ),
      ),
    )
    .orderBy(name, serving, desc(createdAt))
    .as("latest");
  return db
    .select({
      name: latest.name,
      serving: latest.serving,
      calories: latest.calories,
      protein: latest.protein,
      carbs: latest.carbs,
      fat: latest.fat,
    })
    .from(latest)
    .orderBy(desc(latest.createdAt))
    .limit(limit);
}

/** Calories for each day of the week that holds this date, Monday first. */
export async function listWeek(db: Db, userId: string, date: string) {
  const monday = mondayOf(date);
  const days = Array.from({ length: 7 }, (_, day) => shiftDate(monday, day));
  const rows = await db
    .select({
      date: foodEntries.date,
      calories: sql<number>`sum(${foodEntries.calories} * ${foodEntries.quantity})`,
    })
    .from(foodEntries)
    .where(
      and(
        eq(foodEntries.userId, userId),
        between(foodEntries.date, monday, days[6]),
      ),
    )
    .groupBy(foodEntries.date);
  const logged = new Map(rows.map((row) => [row.date, row.calories]));
  return days.map((day) => ({ date: day, calories: logged.get(day) ?? 0 }));
}

export async function changeQuantity(
  db: Db,
  userId: string,
  id: string,
  quantity: number,
) {
  if (!isId(id)) return;
  await db.update(foodEntries).set({ quantity }).where(ownEntry(userId, id));
}

export async function deleteEntry(db: Db, userId: string, id: string) {
  if (!isId(id)) return;
  await db.delete(foodEntries).where(ownEntry(userId, id));
}

/** Matching the user too is what stops people changing each other's entries. */
const ownEntry = (userId: string, id: string) =>
  and(eq(foodEntries.id, id), eq(foodEntries.userId, userId));

export const isId = (id: unknown) =>
  typeof id === "string" && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(id);

export function total(entries: Entry[]): Nutrition {
  const sum = (key: keyof Nutrition) =>
    entries.reduce((all, entry) => all + entry[key] * entry.quantity, 0);
  return {
    calories: sum("calories"),
    protein: sum("protein"),
    carbs: sum("carbs"),
    fat: sum("fat"),
  };
}
