import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { PGlite } from "@electric-sql/pglite";
import { getTableColumns, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { saveCustomFood } from "@/food/custom-foods";
import { addEntry, listEntries } from "@/food/entries";
import { getGoals, saveGoals, startingGoals } from "@/goals/goals";
import { addWater, getWater } from "@/water/water";
import { listWeights, saveWeight } from "@/weights/weights";
import { copyLog, people, tables } from "../../scripts/move-online.mjs";
import { connectDb, createDb, type Db } from "./client";
import * as schema from "./schema";
import { startTestServer } from "./test-server";

let pc: Db;
let server: Awaited<ReturnType<typeof startTestServer>>;
let online: Db;
const date = "2026-12-01";
const food = {
  name: "Mom's rice",
  calories: 80.5,
  protein: 3,
  carbs: 14,
  fat: 1,
};
const email = "me@example.com";

beforeAll(async () => {
  pc = await createDb();
  server = await startTestServer();
  await promisify(execFile)(process.execPath, ["scripts/migrate.mjs"], {
    env: { ...process.env, DATABASE_URL: server.url },
  });
  online = await connectDb(server.url);
});
afterAll(async () => {
  await online.$client.close();
  await server.stop();
  await pc.$client.close();
});

beforeEach(async () => {
  await server.database.exec(`truncate "user" cascade`);
  await online.insert(schema.user).values([
    { id: "account", name: "Me", email },
    { id: "other", name: "Other", email: "other@example.com" },
  ]);
  await pc.execute(sql`truncate "user" cascade`);
  await pc.insert(schema.user).values([
    { id: "guest", name: "Guest", email: "guest@pc", isAnonymous: true },
    { id: "empty", name: "Empty", email: "empty@pc", isAnonymous: true },
  ]);
  const entry = { ...food, date, serving: "1 cup", quantity: 1.5 };
  await addEntry(pc, "guest", { ...entry, meal: "lunch" });
  await saveCustomFood(pc, "guest", { ...food, serving: "1 cup" });
  await saveGoals(pc, "guest", date, { ...startingGoals, calories: 5000 });
  await addWater(pc, "guest", date, 750);
  await saveWeight(pc, "guest", { date, pounds: 180.5 });
});

const pcClient = () => pc.$client as unknown as PGlite;
async function copy(to = email) {
  const client = new pg.Client({ connectionString: server.url });
  await client.connect();
  try {
    return await copyLog(pcClient(), client, "guest", to);
  } finally {
    await client.end();
  }
}

test("everything a person saved on the PC arrives in their account", async () => {
  const before = await listEntries(pc, "guest", date);
  expect(await copy()).toEqual({
    food_entries: 1,
    custom_foods: 1,
    weights: 1,
    water: 1,
    goals: 1,
  });
  expect(await listEntries(online, "account", date)).toEqual(before);
  expect(await listWeights(online, "account", date)).toEqual([
    { date, pounds: 180.5 },
  ]);
  expect(await getWater(online, "account", date)).toBe(750);
  expect((await getGoals(online, "account", date))?.calories).toBe(5000);
  // The PC keeps its own, and nobody else gets any of it.
  expect(await listEntries(pc, "guest", date)).toEqual(before);
  expect(await listEntries(online, "other", date)).toEqual([]);
});

test("copying again is refused, so nothing is counted twice", async () => {
  await copy();
  await expect(copy()).rejects.toThrow("already has food");
  expect(await listEntries(online, "account", date)).toHaveLength(1);
});

test("what the account already chose stays, and an undone glass doesn't", async () => {
  await saveGoals(online, "account", date, startingGoals);
  await saveWeight(online, "account", { date, pounds: 170 });
  await addWater(online, "account", date, 0);
  expect(await copy()).toMatchObject({ goals: 0, weights: 0, water: 1 });
  expect((await getGoals(online, "account", date))?.calories).toBe(2000);
  expect(await listWeights(online, "account", date)).toEqual([
    { date, pounds: 170 },
  ]);
});

test("an email without an account changes nothing", async () => {
  await expect(copy("nobody@example.com")).rejects.toThrow("no account");
});

test("if one part fails, nothing is copied", async () => {
  await server.database.exec("alter table goals rename to goals_gone");
  await expect(copy()).rejects.toThrow();
  await server.database.exec("alter table goals_gone rename to goals");
  expect(await listEntries(online, "account", date)).toEqual([]);
});

test("only people who saved something are offered", async () => {
  expect(await people(pcClient())).toEqual([
    expect.objectContaining({ id: "guest", foods: 1 }),
  ]);
});

test("no table is forgotten", () => {
  const owned = Object.values(schema).flatMap((table) => {
    if (!is(table, PgTable)) return [];
    const owner = (getTableColumns(table) as Record<string, { name: string }>)
      .userId;
    return owner ? [(table as never)[Symbol.for("drizzle:Name")]] : [];
  });
  expect([...tables, "session", "account"].sort()).toEqual(owned.sort());
});
