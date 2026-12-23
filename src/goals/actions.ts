"use server";

import { refresh } from "next/cache";
import { userIdForSave } from "@/auth/user-for-save";
import { isCalendarDate } from "@/dates";
import { getDb } from "@/db/client";
import { parseGoals, saveGoals } from "./goals";

export async function saveGoalsAction(
  date: unknown,
  input: unknown,
): Promise<{ error?: string }> {
  const goals = parseGoals(input);
  if (!goals || !isCalendarDate(date))
    return {
      error:
        "Pick 1,200 to 5,000 calories, 1 to 4 liters, and a weight up to 1500 pounds or none.",
    };
  await saveGoals(await getDb(), await userIdForSave(), date, goals);
  refresh();
  return {};
}
