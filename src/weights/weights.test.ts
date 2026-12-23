import { expect, test } from "vitest";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { listWeights, parseWeight, saveWeight } from "./weights";

const getTestDb = testDb();
const addUsers = (...ids: string[]) =>
  getTestDb()
    .insert(user)
    .values(ids.map((id) => ({ id, name: id, email: `${id}@example.com` })));

test("saving the same day again replaces that day", async () => {
  const db = getTestDb();
  await addUsers("u1");
  await saveWeight(db, "u1", { date: "2026-12-01", pounds: 180 });
  await saveWeight(db, "u1", { date: "2026-12-01", pounds: 179.5 });
  expect(await listWeights(db, "u1", "2026-12-22")).toEqual([
    { date: "2026-12-01", pounds: 179.5 },
  ]);
});

test("a user never sees another user's weights", async () => {
  const db = getTestDb();
  await addUsers("u1", "u2");
  await saveWeight(db, "u1", { date: "2026-12-01", pounds: 180 });
  expect(await listWeights(db, "u2", "2026-12-22")).toEqual([]);
});

test("lists the 90 days up to a date, oldest first", async () => {
  const db = getTestDb();
  await addUsers("u1");
  for (const date of ["2026-12-22", "2026-09-24", "2026-12-01", "2026-09-23"])
    await saveWeight(db, "u1", { date, pounds: 180 });
  const days = await listWeights(db, "u1", "2026-12-22");
  expect(days.map((w) => w.date)).toEqual([
    "2026-09-24",
    "2026-12-01",
    "2026-12-22",
  ]);
});

test.each(["", "abc", "0", "0.04", "-5", "1501", "NaN", null])(
  "refuses %s pounds",
  (pounds) => {
    expect(parseWeight({ date: "2026-12-01", pounds })).toBeNull();
  },
);

test.each(["", "2026-02-30", "2026-13-01", "12/22/2026", "0000-01-01", null])(
  "refuses the date %s",
  (date) => {
    expect(parseWeight({ date, pounds: "180" })).toBeNull();
  },
);

test("accepts 0.1 steps and rounds anything finer", () => {
  const date = "2028-02-29";
  expect(parseWeight({ date, pounds: "179.5" })).toEqual({
    date,
    pounds: 179.5,
  });
  expect(parseWeight({ date, pounds: "179.54" })).toEqual({
    date,
    pounds: 179.5,
  });
});
