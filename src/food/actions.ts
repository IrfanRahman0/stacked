"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/auth/current-user";
import { userIdForSave } from "@/auth/user-for-save";
import { getDb } from "@/db/client";
import {
  addEntry,
  changeQuantity,
  deleteEntry,
  parseEntry,
  parseQuantity,
} from "./entries";

type Result = Promise<{ error?: string }>;
const badAmount = { error: "Enter an amount above 0, up to 10,000." };

export async function addEntryAction(input: unknown): Result {
  const entry = parseEntry(input);
  if (!entry)
    return parseQuantity((input as { quantity?: unknown } | null)?.quantity)
      ? { error: "This food's numbers can't be saved." }
      : badAmount;
  // No refresh() here: it would repeat the USDA search on the page being left.
  await addEntry(await getDb(), await userIdForSave(), entry);
  return {};
}

export async function changeQuantityAction(id: string, input: unknown): Result {
  const quantity = parseQuantity(input);
  if (quantity === null) return badAmount;
  const user = await getCurrentUser();
  if (user) await changeQuantity(await getDb(), user.id, id, quantity);
  refresh();
  return {};
}

export async function deleteEntryAction(id: string): Result {
  const user = await getCurrentUser();
  if (user) await deleteEntry(await getDb(), user.id, id);
  refresh();
  return {};
}
