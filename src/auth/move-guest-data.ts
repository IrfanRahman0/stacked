import { and, eq, notInArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { foodEntries, user, weights } from "@/db/schema";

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
    await tx.delete(user).where(eq(user.id, guestId));
  });
}
