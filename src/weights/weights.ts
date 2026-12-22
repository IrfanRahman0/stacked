import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { weights } from "@/db/schema";

export type Weight = { date: string; pounds: number };

/** Checks values typed into the form. Returns null if either is not usable. */
export function parseWeight(input: {
  date: unknown;
  pounds: unknown;
}): Weight | null {
  const pounds = Math.round(Number(input.pounds) * 10) / 10;
  if (!(pounds >= 0.1 && pounds <= 1500)) return null;
  if (!isCalendarDate(input.date)) return null;
  return { date: input.date, pounds };
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[12]\d{3}-\d\d-\d\d$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  // JavaScript turns February 30 into March 2, so check it comes back the same.
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export async function saveWeight(db: Db, userId: string, weight: Weight) {
  await db
    .insert(weights)
    .values({ userId, ...weight })
    .onConflictDoUpdate({
      target: [weights.userId, weights.date],
      set: { pounds: weight.pounds },
    });
}

export function listWeights(db: Db, userId: string): Promise<Weight[]> {
  return db
    .select({ date: weights.date, pounds: weights.pounds })
    .from(weights)
    .where(eq(weights.userId, userId))
    .orderBy(desc(weights.date))
    .limit(7);
}
