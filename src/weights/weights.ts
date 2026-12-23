import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { isCalendarDate } from "@/dates";
import { weights } from "@/db/schema";

export type Weight = { date: string; pounds: number };

/** Checks values typed into the form. Returns null if either is not usable. */
export function parseWeight(input: {
  date: unknown;
  pounds: unknown;
}): Weight | null {
  const pounds = parsePounds(input.pounds);
  if (pounds === null || !isCalendarDate(input.date)) return null;
  return { date: input.date, pounds };
}

export function parsePounds(input: unknown): number | null {
  const pounds = Math.round(Number(input) * 10) / 10;
  return pounds >= 0.1 && pounds <= 1500 ? pounds : null;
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
