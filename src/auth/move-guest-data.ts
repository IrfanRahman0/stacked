import { and, eq, notInArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  customFoods,
  foodEntries,
  goals,
  user,
  water,
  weights,
} from "@/db/schema";

/** Moves a guest's data to an account and deletes the guest: all of it, or nothing. */
export async function moveGuestData(
  db: Db,
  guestId: string,
  accountId: string,
) {
  if (guestId === accountId) return;
  await db.transaction(async (tx) => {
    await tx
      .update(foodEntries)
      .set({ userId: accountId })
      .where(eq(foodEntries.userId, guestId));
    await tx
      .update(customFoods)
      .set({ userId: accountId })
      .where(eq(customFoods.userId, guestId));
    // One weight per day, so days the account already has keep its number.
    const accountDays = tx
      .select({ date: weights.date })
      .from(weights)
      .where(eq(weights.userId, accountId));
    await tx
      .update(weights)
      .set({ userId: accountId })
      .where(
        and(eq(weights.userId, guestId), notInArray(weights.date, accountDays)),
      );
    await tx.delete(weights).where(eq(weights.userId, guestId));
    // Undoing every glass leaves a day at 0, which should not beat the guest's.
    await tx
      .delete(water)
      .where(and(eq(water.userId, accountId), eq(water.ml, 0)));
    // Water is a running total, so days are not added up: the account's stay.
    const accountWaterDays = tx
      .select({ date: water.date })
      .from(water)
      .where(eq(water.userId, accountId));
    await tx
      .update(water)
      .set({ userId: accountId })
      .where(
        and(
          eq(water.userId, guestId),
          notInArray(water.date, accountWaterDays),
        ),
      );
    await tx.delete(water).where(eq(water.userId, guestId));
    // Goals carry on into later weeks, so a mix of both would change the account's.
    const [accountGoal] = await tx
      .select({ week: goals.week })
      .from(goals)
      .where(eq(goals.userId, accountId))
      .limit(1);
    if (accountGoal) await tx.delete(goals).where(eq(goals.userId, guestId));
    else
      await tx
        .update(goals)
        .set({ userId: accountId })
        .where(eq(goals.userId, guestId));
    await tx.delete(user).where(eq(user.id, guestId));
  });
}
