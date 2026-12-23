import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { water } from "@/db/schema";

export const glassMl = 250;

/** One statement, so quick presses can't overwrite each other. */
export async function addWater(
  db: Db,
  userId: string,
  date: string,
  ml: number,
) {
  await db
    .insert(water)
    .values({ userId, date, ml: Math.max(0, ml) })
    .onConflictDoUpdate({
      target: [water.userId, water.date],
      set: { ml: sql`least(10000, greatest(0, ${water.ml} + ${ml}::integer))` },
    });
}

export async function getWater(db: Db, userId: string, date: string) {
  const [found] = await db
    .select({ ml: water.ml })
    .from(water)
    .where(and(eq(water.userId, userId), eq(water.date, date)));
  return found?.ml ?? 0;
}
