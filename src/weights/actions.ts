"use server";

import { refresh } from "next/cache";
import { userIdForSave } from "@/auth/user-for-save";
import { getDb } from "@/db/client";
import { parseWeight, saveWeight } from "./weights";

export async function saveWeightAction(
  formData: FormData,
): Promise<{ error?: string }> {
  const weight = parseWeight({
    date: formData.get("date"),
    pounds: formData.get("pounds"),
  });
  if (!weight) return { error: "Enter a weight between 0.1 and 1500 pounds." };

  const userId = await userIdForSave();
  await saveWeight(await getDb(), userId, weight);
  refresh();
  return {};
}
