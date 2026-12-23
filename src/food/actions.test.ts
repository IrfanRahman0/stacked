import { beforeEach, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/auth/current-user";
import { userIdForSave } from "@/auth/user-for-save";
import { getDb } from "@/db/client";
import { customFoods, foodEntries, user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import {
  addEntryAction,
  addMealAction,
  changeQuantityAction,
  deleteCustomFoodAction,
  deleteEntryAction,
  logAgainAction,
  saveCustomFoodAction,
  saveMealAction,
} from "./actions";

// Creating guests is tested with the weight form, which uses the same function.
vi.mock("@/auth/user-for-save", () => ({ userIdForSave: vi.fn() }));
vi.mock("@/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));

const getTestDb = testDb();
const all = () => getTestDb().select().from(foodEntries);
const saved = () => getTestDb().select().from(customFoods);
const banana = {
  date: "2026-12-01",
  meal: "breakfast",
  name: "Banana, raw",
  serving: "1 banana",
  quantity: "2",
  calories: 122,
  protein: 1,
  carbs: 28,
  fat: 0.4,
};
const amountError = { error: "Enter an amount above 0, up to 10,000." };

beforeEach(async () => {
  await getTestDb()
    .insert(user)
    .values({ id: "u1", name: "Ada", email: "ada@example.com" });
  vi.mocked(getDb).mockResolvedValue(getTestDb());
  vi.mocked(userIdForSave).mockReset().mockResolvedValue("u1");
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: "u1",
    name: "Ada",
    isGuest: false,
  });
});

test("adds a food for the current user, whatever user the browser names", async () => {
  expect(await addEntryAction({ ...banana, userId: "u2" })).toEqual({});
  expect(await all()).toMatchObject([{ userId: "u1", quantity: 2 }]);
});

test("bad input shows an error and creates no guest", async () => {
  expect(await addEntryAction({ ...banana, quantity: "0" })).toEqual(
    amountError,
  );
  expect(userIdForSave).not.toHaveBeenCalled();
  expect(await all()).toEqual([]);
});

test("a food whose numbers can't be saved doesn't blame the amount", async () => {
  expect(await addEntryAction({ ...banana, calories: 1e6 })).toEqual({
    error: "This food's numbers can't be saved.",
  });
});

test("changes and deletes an entry", async () => {
  await addEntryAction(banana);
  const [{ id }] = await all();
  expect(await changeQuantityAction(id, "3.5")).toEqual({});
  expect(await all()).toMatchObject([{ quantity: 3.5 }]);
  expect(await changeQuantityAction(id, "-1")).toEqual(amountError);
  expect(await all()).toMatchObject([{ quantity: 3.5 }]);
  expect(await deleteEntryAction(id)).toEqual({});
  expect(await all()).toEqual([]);
});

test("a visitor can't change or delete anything, and no guest is created", async () => {
  await addEntryAction(banana);
  vi.mocked(userIdForSave).mockClear();
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  const [{ id }] = await all();
  await changeQuantityAction(id, "5");
  await deleteEntryAction(id);
  expect(await all()).toMatchObject([{ quantity: 2 }]);
  expect(userIdForSave).not.toHaveBeenCalled();
});

const rice = {
  name: "Mom's rice",
  serving: "1 bowl",
  calories: "350",
  protein: "",
  carbs: "",
  fat: "",
};
const foodError = {
  error: "Give it a name, a serving and calories from 0 to 10,000.",
};

test("saves, changes and deletes the user's own food", async () => {
  expect(await saveCustomFoodAction({ ...rice, userId: "u2" })).toEqual({});
  const [food] = await saved();
  expect(food).toMatchObject({ userId: "u1", calories: 350, protein: 0 });
  await saveCustomFoodAction({ ...rice, calories: "400" }, food.id);
  expect(await saved()).toMatchObject([{ id: food.id, calories: 400 }]);
  await deleteCustomFoodAction(food.id);
  expect(await saved()).toEqual([]);
});

test("a food without calories shows an error and creates no guest", async () => {
  expect(await saveCustomFoodAction({ ...rice, calories: "" })).toEqual(
    foodError,
  );
  expect(userIdForSave).not.toHaveBeenCalled();
  expect(await saved()).toEqual([]);
});

test("too much protein, carbs or fat is not blamed on the calories", async () => {
  expect(await saveCustomFoodAction({ ...rice, carbs: "1001" })).toEqual({
    error: "Protein, carbs and fat go from 0 to 1,000 g.",
  });
});

test("a visitor can't change or delete a food", async () => {
  await saveCustomFoodAction(rice);
  const [{ id }] = await saved();
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  await saveCustomFoodAction({ ...rice, name: "Stolen" }, id);
  await deleteCustomFoodAction(id);
  expect(await saved()).toMatchObject([{ name: "Mom's rice" }]);
});

test("saves a logged meal as one food, with only that meal's foods", async () => {
  await addEntryAction({ ...banana, calories: 100, protein: 2 });
  await addEntryAction({ ...banana, quantity: 1, calories: 50, protein: 3 });
  await addEntryAction({ ...banana, meal: "lunch" });
  expect(await saveMealAction(banana.date, "breakfast", " Usual ")).toEqual({});
  expect(await saved()).toMatchObject([
    { name: "Usual", serving: "1 meal", calories: 250, protein: 7 },
  ]);
});

test("a saved meal's numbers have no long tails", async () => {
  await addEntryAction({
    ...banana,
    quantity: 3,
    protein: 1.1,
    calories: 33.33,
  });
  await saveMealAction(banana.date, "breakfast", "Usual");
  expect(await saved()).toMatchObject([{ protein: 3.3, calories: 100 }]);
});

test("a meal that can't be saved says why", async () => {
  expect(await saveMealAction(banana.date, "breakfast", "Usual")).toEqual({
    error: "Log some food first.",
  });
  await addEntryAction({ ...banana, quantity: 9000 });
  expect(await saveMealAction(banana.date, "breakfast", " ")).toEqual({
    error: "Give the meal a name.",
  });
  expect(await saveMealAction(banana.date, "breakfast", "Usual")).toEqual({
    error: "This meal's numbers can't be saved.",
  });
  expect(await saveMealAction("someday", "brunch", "Usual")).toEqual({
    error: "Log some food first.",
  });
  expect(await saved()).toEqual([]);
});

test("logs a past meal, or the whole day, again", async () => {
  await addEntryAction(banana);
  await addEntryAction({ ...banana, meal: "lunch" });
  const today = "2026-12-05";
  expect(await logAgainAction(banana.date, today, "lunch")).toEqual({});
  expect(await all()).toHaveLength(3);
  expect(await logAgainAction(banana.date, today)).toEqual({});
  const copies = (await all()).filter((entry) => entry.date === today);
  expect(copies.map((entry) => entry.meal).sort()).toEqual([
    "breakfast",
    "lunch",
    "lunch",
  ]);
});

test("logging again needs real days, a real meal and some food", async () => {
  await addEntryAction(banana);
  const nothing = { error: "There is no food here to log again." };
  for (const [from, to, meal] of [
    ["2026-11-01", "2026-12-05"],
    [banana.date, "someday"],
    [banana.date, banana.date],
    [banana.date, "2026-12-05", "brunch"],
  ])
    expect(await logAgainAction(from, to, meal)).toEqual(nothing);
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  expect(await logAgainAction(banana.date, "2026-12-05")).toEqual(nothing);
  expect(await all()).toHaveLength(1);
});

test("a typed meal is saved whole and in order, or not at all", async () => {
  const names = ["Eggs", "Toast", "Jam", "Tea"];
  const meal = names.map((name) => ({ ...banana, name }));
  expect(await addMealAction([...meal, { ...banana, quantity: "0" }])).toEqual({
    error: "Enter an amount above 0, up to 10,000, for every food.",
  });
  for (const bad of [null, "x", {}, [], [null], Array(51).fill(banana)])
    expect((await addMealAction(bad)).error).toBeDefined();
  expect(await all()).toHaveLength(0);
  expect(await addMealAction(meal)).toEqual({});
  const saved = (await all()).sort((a, b) => +a.createdAt - +b.createdAt);
  expect(saved.map(({ name }) => name)).toEqual(names);
});
