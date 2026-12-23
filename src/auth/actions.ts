"use server";

import { getDb } from "@/db/client";
import { getCurrentUser } from "./current-user";
import { deleteAccount } from "./delete-account";

export async function deleteAccountAction(): Promise<{ error?: string }> {
  const user = await getCurrentUser();
  if (user) await deleteAccount(await getDb(), user.id);
  return {};
}
