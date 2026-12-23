import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  customFoods,
  foodEntries,
  goals,
  user,
  water,
  weights,
} from "@/db/schema";

/** Deletes a person and everything they saved: all of it, or nothing. */
export async function deleteAccount(db: Db, userId: string) {
  await db.transaction(async (tx) => {
    for (const table of [foodEntries, customFoods, weights, water, goals])
      await tx.delete(table).where(eq(table.userId, userId));
    // Their logins and password go with them.
    await tx.delete(user).where(eq(user.id, userId));
  });
}
