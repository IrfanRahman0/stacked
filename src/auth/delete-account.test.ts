import { getTableColumns, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { expect, test } from "vitest";
import * as schema from "@/db/schema";
import { testDb } from "@/db/test-db";
import { saveCustomFood } from "@/food/custom-foods";
import { addEntry } from "@/food/entries";
import { saveGoals, startingGoals } from "@/goals/goals";
import { addWater } from "@/water/water";
import { saveWeight } from "@/weights/weights";
import { createAuth } from "./auth";
import { deleteAccount } from "./delete-account";
import { ada, post } from "./test-helpers";

const getTestDb = testDb();
const date = "2026-12-01";
const food = { name: "Toast", calories: 80, protein: 3, carbs: 14, fat: 1 };

async function personWithData(email: string) {
  const db = getTestDb();
  const auth = createAuth(db);
  const res = await post(auth, "/sign-up/email", { body: { ...ada, email } });
  const { id } = (await res.json()).user;
  const entry = { ...food, date, serving: "1 slice", quantity: 1 };
  await addEntry(db, id, { ...entry, meal: "breakfast" });
  await saveCustomFood(db, id, { ...food, serving: "1 slice" });
  await saveGoals(db, id, date, startingGoals);
  await addWater(db, id, date, 250);
  await saveWeight(db, id, { date, pounds: 180 });
  return id as string;
}

/** Every table that belongs to a user, so a new one can't be forgotten. */
async function rowsPerTable(id: string) {
  const counts: Record<string, number> = {};
  for (const [name, table] of Object.entries(schema)) {
    if (!is(table, PgTable)) continue;
    const columns = getTableColumns(table) as Record<string, unknown>;
    const owner = name === "user" ? "id" : "userId";
    if (!(owner in columns)) continue;
    const rows = await getTestDb().select().from(table);
    counts[name] = rows.filter(
      (row) => (row as Record<string, unknown>)[owner] === id,
    ).length;
  }
  return counts;
}

test("deleting an account removes everything of that person's, and only that", async () => {
  const leaving = await personWithData("leaving@example.com");
  const staying = await personWithData("staying@example.com");
  const before = await rowsPerTable(staying);
  expect(Object.keys(before).length).toBeGreaterThanOrEqual(8);
  // If this fails, a new table needs data in personWithData above.
  expect(Object.values(before)).not.toContain(0);

  await deleteAccount(getTestDb(), leaving);

  const left = Object.values(await rowsPerTable(leaving));
  expect(left.every((count) => count === 0)).toBe(true);
  expect(await rowsPerTable(staying)).toEqual(before);
});
