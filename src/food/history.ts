import { and, asc, between, count, desc, eq, lte, sql } from "drizzle-orm";
import { shiftDate } from "@/dates";
import type { Db } from "@/db/client";
import { foodEntries } from "@/db/schema";
import type { Meal } from "./entries";

/** Everything the page shows about the time up to and including this day. */
export async function getHistory(db: Db, userId: string, date: string) {
  const first = shiftDate(date, -83);
  const [year, month] = date.split("-").map(Number);
  const firstMonth = new Date(Date.UTC(year, month - 6)) // months count from 0
    .toISOString()
    .slice(0, 10);
  const from = (start: string) =>
    and(eq(foodEntries.userId, userId), between(foodEntries.date, start, date));

  const [rows, mostEaten, streak] = await Promise.all([
    db
      .select({
        date: foodEntries.date,
        meal: foodEntries.meal,
        calories: sql<number>`sum(${foodEntries.calories} * ${foodEntries.quantity})`,
      })
      .from(foodEntries)
      .where(from(firstMonth))
      .groupBy(foodEntries.date, foodEntries.meal),
    db
      .select({ name: foodEntries.name, times: count() })
      .from(foodEntries)
      .where(from(first))
      .groupBy(foodEntries.name)
      .orderBy(desc(count()), asc(foodEntries.name))
      .limit(5),
    getStreak(db, userId, date),
  ]);

  const logged = new Map<
    string,
    { calories: number; meal: Meal; most: number }
  >();
  for (const { date, meal, calories } of rows) {
    const day = logged.get(date) ?? { calories: 0, meal, most: -1 };
    day.calories += calories;
    if (calories > day.most) Object.assign(day, { meal, most: calories });
    logged.set(date, day);
  }

  const months = new Map<string, number[]>();
  for (const [date, { calories }] of logged) {
    const month = `${date.slice(0, 7)}-01`;
    months.set(month, [...(months.get(month) ?? []), calories]);
  }

  return {
    days: Array.from({ length: 84 }, (_, index) => {
      const day = shiftDate(first, index);
      const { calories = 0, meal = null } = logged.get(day) ?? {};
      return { date: day, calories, meal };
    }),
    months: [...months]
      .map(([month, days]) => ({
        month,
        calories: days.reduce((sum, day) => sum + day, 0) / days.length,
      }))
      .sort((a, b) => a.month.localeCompare(b.month)),
    mostEaten,
    streak,
  };
}

/** Days logged in a row. A day not logged yet doesn't end the streak. */
async function getStreak(db: Db, userId: string, date: string) {
  const days = db
    .selectDistinct({ date: foodEntries.date })
    .from(foodEntries)
    .where(and(eq(foodEntries.userId, userId), lte(foodEntries.date, date)))
    .as("days");
  // Counting back from the newest day, days in a row all give the same sum.
  const runs = db
    .select({
      date: days.date,
      run: sql`${days.date} + row_number() over (order by ${days.date} desc)::int`.as(
        "run",
      ),
    })
    .from(days)
    .as("runs");
  const last = sql<string>`max(${runs.date})::text`;
  const [latest] = await db
    .select({ last, length: count() })
    .from(runs)
    .groupBy(runs.run)
    .orderBy(desc(last))
    .limit(1);
  return latest && latest.last >= shiftDate(date, -1) ? latest.length : 0;
}
