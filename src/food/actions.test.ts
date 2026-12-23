import { beforeEach, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/auth/current-user";
import { userIdForSave } from "@/auth/user-for-save";
import { getDb } from "@/db/client";
import { foodEntries, user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import {
  addEntryAction,
  changeQuantityAction,
  deleteEntryAction,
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
