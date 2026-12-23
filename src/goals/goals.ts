import { and, desc, eq, lte } from "drizzle-orm";
import { mondayOf } from "@/dates";
import type { Db } from "@/db/client";
import { goals } from "@/db/schema";
import { parsePounds } from "@/weights/weights";

/** Calories and water are for one day. The week's goal is seven times that. */
export type Goals = {
  calories: number;
  waterMl: number;
  pounds: number | null;
};

/** Shown until someone sets their own. A placeholder, not advice. */
export const startingGoals: Goals = {
  calories: 2000,
  waterMl: 2000,
  pounds: null,
};

/** The least a day's goal can be, and the least the site ever suggests. */
export const leastCalories = 1200;

/** Checks what the browser sent. Returns null if any part is not usable. */
export function parseGoals(input: unknown): Goals | null {
  if (typeof input !== "object" || input === null) return null;
  const raw = input as Record<string, unknown>;
  const calories = Number(raw.calories);
  const waterMl = Number(raw.waterMl);
  const noWeight = raw.pounds === null || raw.pounds === "";
  const pounds = noWeight ? null : parsePounds(raw.pounds);
  if (
    !isWholeBetween(calories, leastCalories, 5000) ||
    !isWholeBetween(waterMl, 1000, 4000) ||
    (pounds === null && !noWeight)
  )
    return null;
  return { calories, waterMl, pounds };
}

const isWholeBetween = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;

/** Goals count from the week of this date on, so past weeks keep theirs. */
export async function saveGoals(
  db: Db,
  userId: string,
  date: string,
  values: Goals,
) {
  await db
    .insert(goals)
    .values({ userId, week: mondayOf(date), ...values })
    .onConflictDoUpdate({ target: [goals.userId, goals.week], set: values });
}

export async function getGoals(
  db: Db,
  userId: string,
  date: string,
): Promise<Goals | null> {
  const [found] = await db
    .select({
      calories: goals.calories,
      waterMl: goals.waterMl,
      pounds: goals.pounds,
    })
    .from(goals)
    .where(and(eq(goals.userId, userId), lte(goals.week, mondayOf(date))))
    .orderBy(desc(goals.week))
    .limit(1);
  return found ?? null;
}
