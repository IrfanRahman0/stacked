import { beforeEach, expect, test } from "vitest";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import {
  deleteCustomFood,
  listCustomFoods,
  parseCustomFood,
  saveCustomFood,
} from "./custom-foods";
import { addEntry, listEntries } from "./entries";

const getTestDb = testDb();
const typed = {
  name: " Mom's rice ",
  serving: "1 bowl",
  calories: "350",
  protein: "",
  carbs: "70",
  fat: "",
};
const rice = {
  name: "Mom's rice",
  serving: "1 bowl",
  calories: 350,
  protein: 0,
  carbs: 70,
  fat: 0,
};
const save = (food = rice, userId = "u1", id?: string) =>
  saveCustomFood(getTestDb(), userId, food, id);
/** Things saved in the same millisecond have no order, so tests take a moment. */
const aMoment = () => new Promise((done) => setTimeout(done, 3));
const list = (query?: string, userId = "u1") =>
  listCustomFoods(getTestDb(), userId, query);
const names = async (query?: string) =>
  (await list(query)).map((food) => food.name);

beforeEach(() =>
  getTestDb()
    .insert(user)
    .values(
      ["u1", "u2"].map((id) => ({ id, name: id, email: `${id}@example.com` })),
    ),
);

test("an empty protein, carbs or fat counts as 0", () => {
  expect(parseCustomFood(typed)).toEqual(rice);
});

test.each([
  ["no name", { name: " " }],
  ["no serving", { serving: "" }],
  ["no calories", { calories: "" }],
  ["negative calories", { calories: "-1" }],
  ["too many calories", { calories: "10001" }],
  ["fat that is not a number", { fat: "lots" }],
  ["a very long name", { name: "x".repeat(301) }],
])("refuses %s", (_why, change) => {
  expect(parseCustomFood({ ...typed, ...change })).toBeNull();
});

test("refuses something that is not a food", () => {
  expect(parseCustomFood(null)).toBeNull();
  expect(parseCustomFood("rice")).toBeNull();
});

test("lists the newest first, and finds every word in any form", async () => {
  for (const name of ["Rice", "Berry pie", "Chicken rice bowl"]) {
    await save({ ...rice, name });
    await aMoment();
  }
  expect(await names()).toEqual(["Chicken rice bowl", "Berry pie", "Rice"]);
  expect(await names("BERRIES")).toEqual(["Berry pie"]);
  expect(await names("rice bowl")).toEqual(["Chicken rice bowl"]);
  expect(await names("ric")).toEqual(["Chicken rice bowl", "Rice"]);
  expect(await names("soup")).toEqual([]);
  expect(await names("!!!")).toEqual([]);
});

test("finds part of a word as it is written", async () => {
  for (const name of ["Mayo", "米饭"]) await save({ ...rice, name });
  expect(await names("may")).toEqual(["Mayo"]);
  expect(await names("饭")).toEqual(["米饭"]);
});

test("nobody can see, change or delete someone else's food", async () => {
  await save();
  const [{ id }] = await list();
  expect(await list(undefined, "u2")).toEqual([]);
  await save({ ...rice, name: "Stolen" }, "u2", id);
  await deleteCustomFood(getTestDb(), "u2", id);
  expect(await list()).toEqual([{ id, ...rice }]);
  expect(await list(undefined, "u2")).toEqual([]);
});

test("a made-up id changes nothing", async () => {
  await save();
  await save({ ...rice, name: "Other" }, "u1", "not-an-id");
  await deleteCustomFood(getTestDb(), "u1", "not-an-id");
  expect(await names()).toEqual(["Mom's rice"]);
});

test("changing or deleting a food leaves logged days alone", async () => {
  await save();
  const [{ id }] = await list();
  const date = "2026-12-01";
  await addEntry(getTestDb(), "u1", {
    ...rice,
    date,
    meal: "lunch",
    quantity: 1,
  });
  await save({ ...rice, calories: 400 }, "u1", id);
  expect(await list()).toMatchObject([{ id, calories: 400 }]);
  await deleteCustomFood(getTestDb(), "u1", id);
  expect(await list()).toEqual([]);
  expect(await listEntries(getTestDb(), "u1", date)).toMatchObject([
    { calories: 350 },
  ]);
});
