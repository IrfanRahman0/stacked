import { and, eq, notInArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { weights } from "@/db/schema";

/** Gives a guest's data to an account: all of it, or none if anything fails. */
export async function moveGuestData(
  db: Db,
  guestId: string,
  accountId: string,
) {
  if (guestId === accountId) return;
  await db.transaction(async (tx) => {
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
  });
}
