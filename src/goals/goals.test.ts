import { expect, test } from "vitest";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { getGoals, parseGoals, saveGoals, startingGoals } from "./goals";

const getTestDb = testDb();
const addUsers = (...ids: string[]) =>
  getTestDb()
    .insert(user)
    .values(ids.map((id) => ({ id, name: id, email: `${id}@example.com` })));
const goals = { calories: 2200, waterMl: 2500, pounds: 172.5 };

test("accepts goals as typed into the form, with or without a weight", () => {
  expect(
    parseGoals({ calories: "2200", waterMl: "2500", pounds: "172.5" }),
  ).toEqual(goals);
  expect(parseGoals({ ...goals, pounds: "" })).toEqual({
    ...goals,
    pounds: null,
  });
  expect(parseGoals(startingGoals)).toEqual(startingGoals);
});

test.each([
  { calories: 1199 },
  { calories: 5001 },
  { calories: 2200.5 },
  { calories: "abc" },
  { calories: "" },
  { calories: null },
  { calories: "1e999" },
  { waterMl: 999 },
  { waterMl: 4001 },
  { waterMl: undefined },
  { pounds: "0" },
  { pounds: "1501" },
  { pounds: "abc" },
])("refuses %o", (change) => {
  expect(parseGoals({ ...goals, ...change })).toBeNull();
});

test.each([null, "2200", undefined])("refuses %s instead of goals", (input) => {
  expect(parseGoals(input)).toBeNull();
});

test("a new goal counts from this week on and past weeks keep theirs", async () => {
  const db = getTestDb();
  await addUsers("u1");
  expect(await getGoals(db, "u1", "2026-12-22")).toBeNull();
  await saveGoals(db, "u1", "2026-12-09", goals);
  await saveGoals(db, "u1", "2026-12-23", { ...goals, calories: 1900 });

  expect(await getGoals(db, "u1", "2026-12-06")).toBeNull();
  expect(await getGoals(db, "u1", "2026-12-20")).toEqual(goals);
  // Monday of the same week, and weeks later
  expect((await getGoals(db, "u1", "2026-12-21"))?.calories).toBe(1900);
  expect((await getGoals(db, "u1", "2027-03-01"))?.calories).toBe(1900);
});

test("saving twice in one week keeps the last one", async () => {
  const db = getTestDb();
  await addUsers("u1");
  await saveGoals(db, "u1", "2026-12-21", goals);
  await saveGoals(db, "u1", "2026-12-27", { ...goals, pounds: null });
  expect(await getGoals(db, "u1", "2026-12-21")).toEqual({
    ...goals,
    pounds: null,
  });
});

test("a user never sees another user's goals", async () => {
  const db = getTestDb();
  await addUsers("u1", "u2");
  await saveGoals(db, "u1", "2026-12-21", goals);
  expect(await getGoals(db, "u2", "2026-12-21")).toBeNull();
});
