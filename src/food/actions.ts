"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/auth/current-user";
import { userIdForSave } from "@/auth/user-for-save";
import { getDb } from "@/db/client";
import { isCalendarDate } from "@/dates";
import {
  deleteCustomFood,
  parseCustomFood,
  saveCustomFood,
} from "./custom-foods";
import {
  addEntries,
  addEntry,
  changeQuantity,
  copyEntries,
  deleteEntry,
  isMeal,
  isShortText,
  listEntries,
  parseEntry,
  parseQuantity,
  total,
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

/** Adds a typed meal after the user checked it. */
export async function addMealAction(input: unknown): Result {
  const foods = Array.isArray(input) ? input.slice(0, 51) : [];
  const entries = foods.map(parseEntry).filter((entry) => entry !== null);
  if (!entries.length || entries.length > 50 || entries.length < foods.length)
    return {
      error: "Enter an amount above 0, up to 10,000, for every food.",
    };
  await addEntries(await getDb(), await userIdForSave(), entries);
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

/** Adds a food of the user's own, or changes it when given its id. */
export async function saveCustomFoodAction(
  input: unknown,
  id?: string,
): Result {
  const food = parseCustomFood(input);
  if (!food)
    return {
      error: parseCustomFood({
        ...(input as object),
        protein: 0,
        carbs: 0,
        fat: 0,
      })
        ? "Protein, carbs and fat go from 0 to 1,000 g."
        : "Give it a name, a serving and calories from 0 to 10,000.",
    };
  if (id === undefined) {
    // No refresh() here: the form opens the list without repeating the search.
    await saveCustomFood(await getDb(), await userIdForSave(), food);
    return {};
  }
  const user = await getCurrentUser();
  if (user) await saveCustomFood(await getDb(), user.id, food, id);
  refresh();
  return {};
}

export async function deleteCustomFoodAction(id: string): Result {
  const user = await getCurrentUser();
  if (user) await deleteCustomFood(await getDb(), user.id, id);
  refresh();
  return {};
}

/** Saves what is logged in one meal as a single food, to add again later. */
export async function saveMealAction(
  date: string,
  meal: string,
  name: string,
): Result {
  const user = await getCurrentUser();
  const entries =
    user && isCalendarDate(date)
      ? (await listEntries(await getDb(), user.id, date)).filter(
          (entry) => entry.meal === meal,
        )
      : [];
  if (!user || entries.length === 0) return { error: "Log some food first." };
  if (!isShortText(name)) return { error: "Give the meal a name." };
  const oneDecimal = Object.entries(total(entries)).map(([part, value]) => [
    part,
    Math.round(value * 10) / 10,
  ]);
  const food = parseCustomFood({
    name,
    serving: "1 meal",
    ...Object.fromEntries(oneDecimal),
  });
  if (!food) return { error: "This meal's numbers can't be saved." };
  await saveCustomFood(await getDb(), user.id, food);
  return {};
}

/** Adds a past meal, or the whole day without one, to another day. */
export async function logAgainAction(
  from: string,
  to: string,
  meal?: string,
): Result {
  const user = await getCurrentUser();
  const usable =
    isCalendarDate(from) &&
    isCalendarDate(to) &&
    from !== to &&
    (meal === undefined || isMeal(meal));
  // No refresh() here: the button opens the other day.
  if (
    user &&
    usable &&
    (await copyEntries(await getDb(), user.id, from, to, meal))
  )
    return {};
  return { error: "There is no food here to log again." };
}
