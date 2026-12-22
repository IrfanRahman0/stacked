"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { getAuth } from "@/auth/auth";
import { getDb } from "@/db/client";
import { parseWeight, saveWeight } from "./weights";

export type SaveState = { error?: string };

export async function saveWeightAction(
  _previous: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const weight = parseWeight({
    date: formData.get("date"),
    pounds: formData.get("pounds"),
  });
  if (!weight) return { error: "Enter a weight between 0.1 and 1500 pounds." };

  const auth = await getAuth();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  // The first save is what turns a visitor into a guest.
  const { user } =
    session ?? (await auth.api.signInAnonymous({ headers: requestHeaders }));

  await saveWeight(await getDb(), user.id, weight);
  refresh();
  return {};
}
