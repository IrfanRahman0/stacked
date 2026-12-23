import { beforeEach, expect, test } from "vitest";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { saveCustomFood } from "./custom-foods";
import {
  addEntry as saveEntry,
  changeQuantity,
  copyEntries,
  deleteEntry,
  listEntries,
  listRecentFoods,
  listWeek,
  type NewEntry,
  parseEntry,
  parseQuantity,
  total,
} from "./entries";

const getTestDb = testDb();
const day = "2026-12-01";
const banana: NewEntry = {
  date: day,
  meal: "breakfast",
  name: "Banana, raw",
  serving: "1 banana",
  quantity: 2,
  calories: 100,
  protein: 1,
  carbs: 25,
  fat: 0.5,
};
const egg: NewEntry = {
  ...banana,
  name: "Egg",
  serving: "1 egg",
  quantity: 1.5,
  calories: 80,
  protein: 6,
  carbs: 0,
  fat: 5,
};

beforeEach(() =>
  getTestDb()
    .insert(user)
    .values(
      ["u1", "u2"].map((id) => ({ id, name: id, email: `${id}@example.com` })),
    ),
);
/** Foods saved in the same millisecond have no order, so tests take a moment. */
async function addEntry(...entry: Parameters<typeof saveEntry>) {
  await saveEntry(...entry);
  await new Promise((done) => setTimeout(done, 3));
}
const list = (userId = "u1", date = day) =>
  listEntries(getTestDb(), userId, date);

test("adds up a day", async () => {
  await addEntry(getTestDb(), "u1", banana);
  await addEntry(getTestDb(), "u1", egg);
  const entries = await list();
  expect(entries.map((e) => e.name)).toEqual(["Banana, raw", "Egg"]);
  expect(total(entries)).toEqual({
    calories: 320,
    protein: 11,
    carbs: 50,
    fat: 8.5,
  });
});

test("lists only that day and that user", async () => {
  await addEntry(getTestDb(), "u1", banana);
  expect(await list("u1", "2026-12-02")).toEqual([]);
  expect(await list("u2")).toEqual([]);
});

test("another user can't change or delete an entry", async () => {
  const db = getTestDb();
  await addEntry(db, "u1", banana);
  const before = await list();
  await changeQuantity(db, "u2", before[0].id, 9);
  await deleteEntry(db, "u2", before[0].id);
  expect(await list()).toEqual(before);
});

test("changing the quantity keeps the food's own numbers", async () => {
  const db = getTestDb();
  await addEntry(db, "u1", banana);
  const [entry] = await list();
  await changeQuantity(db, "u1", entry.id, 0.5);
  expect(await list()).toEqual([{ ...entry, quantity: 0.5 }]);
});

test("deleting removes only that entry", async () => {
  const db = getTestDb();
  await addEntry(db, "u1", banana);
  await addEntry(db, "u1", egg);
  await deleteEntry(db, "u1", (await list())[0].id);
  expect((await list()).map((e) => e.name)).toEqual(["Egg"]);
});

test("an id that isn't an id is ignored, not a crash", async () => {
  const db = getTestDb();
  await addEntry(db, "u1", banana);
  await changeQuantity(db, "u1", "nope", 1);
  await deleteEntry(db, "u1", "' or 1=1 --");
  expect(await list()).toHaveLength(1);
});

test.each([0, -1, "abc", "", " ", "1e999", 10001, null, undefined, [5]])(
  "refuses the quantity %j",
  (quantity) => {
    expect(parseQuantity(quantity)).toBeNull();
    expect(parseEntry({ ...banana, quantity })).toBeNull();
  },
);

test("accepts a typed quantity", () => {
  expect(parseQuantity("1.5")).toBe(1.5);
  expect(parseEntry({ ...banana, quantity: "0.25" })?.quantity).toBe(0.25);
});

test.each([
  ["a date that doesn't exist", { date: "2026-02-30" }],
  ["an unknown meal", { meal: "brunch" }],
  ["an empty name", { name: "  " }],
  ["a name over 300 characters", { name: "a".repeat(301) }],
  ["no serving", { serving: undefined }],
  ["negative calories", { calories: -1 }],
  ["missing protein", { protein: undefined }],
  ["calories that aren't a number", { calories: NaN }],
  ["huge fat", { fat: 1e9 }],
])("refuses an entry with %s", (_reason, change) => {
  expect(parseEntry({ ...banana, ...change })).toBeNull();
});

test.each([null, undefined, "text", 5, []])(
  "refuses %j as an entry",
  (input) => {
    expect(parseEntry(input)).toBeNull();
  },
);

test("keeps only the fields it knows, so nobody can pick a user or id", () => {
  expect(parseEntry({ ...banana, userId: "u2", id: "x" })).toEqual(banana);
});

test("the week always has seven days and skips other people's food", async () => {
  const db = getTestDb();
  await addEntry(db, "u1", { ...banana, date: "2026-12-21" });
  await addEntry(db, "u1", { ...egg, date: "2026-12-21" });
  await addEntry(db, "u1", { ...banana, date: "2026-12-27" });
  await addEntry(db, "u1", { ...banana, date: "2026-12-20" });
  await addEntry(db, "u1", { ...banana, date: "2026-12-28" });
  await addEntry(db, "u2", { ...banana, date: "2026-12-22" });
  expect(await listWeek(db, "u1", "2026-12-24")).toEqual([
    { date: "2026-12-21", calories: 320 },
    { date: "2026-12-22", calories: 0 },
    { date: "2026-12-23", calories: 0 },
    { date: "2026-12-24", calories: 0 },
    { date: "2026-12-25", calories: 0 },
    { date: "2026-12-26", calories: 0 },
    { date: "2026-12-27", calories: 200 },
  ]);
});

test("copying adds to the other day, in order, and replaces nothing", async () => {
  const db = getTestDb();
  const today = "2026-12-05";
  await addEntry(db, "u1", { ...egg, date: today });
  const names = ["Oats", "Milk", "Tea", "Jam", "Toast"];
  for (const name of names) {
    await addEntry(db, "u1", { ...banana, name });
  }
  await addEntry(db, "u1", { ...egg, meal: "lunch" });
  await addEntry(db, "u2", { ...banana, name: "Not mine" });

  expect(await copyEntries(db, "u1", day, today, "breakfast")).toBe(5);
  const copied = await list("u1", today);
  expect(copied.map((entry) => entry.name)).toEqual(["Egg", ...names]);
  expect(copied[1]).toMatchObject({ ...banana, name: "Oats", date: today });

  expect(await copyEntries(db, "u1", day, today)).toBe(6);
  expect(await list("u1", today)).toHaveLength(12);
  expect(await list("u1", day)).toHaveLength(6);
  expect(await copyEntries(db, "u1", "2026-11-01", today)).toBe(0);
});

test("recent foods: newest first, each once, with its latest numbers", async () => {
  const db = getTestDb();
  await addEntry(db, "u1", { ...banana, calories: 90 });
  await addEntry(db, "u1", egg);
  await addEntry(db, "u1", { ...banana, serving: "g", calories: 1 });
  await addEntry(db, "u1", { ...banana, date: "2026-11-01", meal: "lunch" });
  await addEntry(db, "u2", { ...banana, name: "Not mine" });
  const recent = await listRecentFoods(db, "u1");
  expect(recent.map(({ name, serving }) => [name, serving])).toEqual([
    ["Banana, raw", "1 banana"],
    ["Banana, raw", "g"],
    ["Egg", "1 egg"],
  ]);
  expect(recent[0]).toEqual({
    name: "Banana, raw",
    serving: "1 banana",
    calories: 100,
    protein: 1,
    carbs: 25,
    fat: 0.5,
  });
});

test("recent foods stop at eight and skip the user's saved foods", async () => {
  const db = getTestDb();
  for (let n = 1; n <= 10; n++)
    await addEntry(db, "u1", { ...egg, name: `Food ${n}` });
  await saveCustomFood(db, "u1", { ...egg, name: "Food 10" });
  await saveCustomFood(db, "u2", { ...egg, name: "Food 9" });
  const names = (await listRecentFoods(db, "u1")).map((food) => food.name);
  expect(names).toEqual([9, 8, 7, 6, 5, 4, 3, 2].map((n) => `Food ${n}`));
});
