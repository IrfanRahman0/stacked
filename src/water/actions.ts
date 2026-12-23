"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/auth/current-user";
import { userIdForSave } from "@/auth/user-for-save";
import { isCalendarDate } from "@/dates";
import { getDb } from "@/db/client";
import { glassMl } from "./liters";
import { addWater } from "./water";

/** Adds one glass, or takes one away. */
export async function addWaterAction(
  date: unknown,
  ml: unknown,
): Promise<{ error?: string }> {
  if (!isCalendarDate(date) || (ml !== glassMl && ml !== -glassMl))
    return { error: "Add one glass at a time." };
  // Undo has nothing to take from a visitor who never saved anything.
  const userId = ml > 0 ? await userIdForSave() : (await getCurrentUser())?.id;
  if (userId) await addWater(await getDb(), userId, date, ml);
  refresh();
  return {};
}
