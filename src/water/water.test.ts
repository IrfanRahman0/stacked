import { expect, test } from "vitest";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { addWater, getWater } from "./water";

const getTestDb = testDb();
const day = "2026-12-22";
const addUsers = (...ids: string[]) =>
  getTestDb()
    .insert(user)
    .values(ids.map((id) => ({ id, name: id, email: `${id}@example.com` })));

test("two glasses added at the same moment both count", async () => {
  const db = getTestDb();
  await addUsers("u1");
  await Promise.all([
    addWater(db, "u1", day, 250),
    addWater(db, "u1", day, 250),
  ]);
  expect(await getWater(db, "u1", day)).toBe(500);
});

test("taking a glass away after adding two leaves one", async () => {
  const db = getTestDb();
  await addUsers("u1");
  for (const ml of [250, 250, -250]) await addWater(db, "u1", day, ml);
  expect(await getWater(db, "u1", day)).toBe(250);
});

test("water never goes below 0 or above 10,000 ml", async () => {
  const db = getTestDb();
  await addUsers("u1");
  await addWater(db, "u1", day, -250);
  await addWater(db, "u1", day, -250);
  expect(await getWater(db, "u1", day)).toBe(0);
  for (let glass = 0; glass < 42; glass++) await addWater(db, "u1", day, 250);
  expect(await getWater(db, "u1", day)).toBe(10_000);
});

test("each day and each user has their own water", async () => {
  const db = getTestDb();
  await addUsers("u1", "u2");
  await addWater(db, "u1", day, 250);
  expect(await getWater(db, "u1", "2026-12-23")).toBe(0);
  expect(await getWater(db, "u2", day)).toBe(0);
});
