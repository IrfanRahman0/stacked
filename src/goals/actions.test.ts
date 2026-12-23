import { beforeEach, expect, test, vi } from "vitest";
import { getDb } from "@/db/client";
import { goals, user, water } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { addWaterAction } from "@/water/actions";
import { saveGoalsAction } from "./actions";

vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));
vi.mock("next/cache", () => ({ refresh: () => {} }));

// Stands in for the visitor's browser: remembers cookies between saves.
const browser = vi.hoisted(() => {
  const cookies = new Map<string, string>();
  return {
    cookies,
    maxAges: [] as (number | undefined)[],
    header: () =>
      [...cookies]
        .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
        .join("; "),
  };
});
vi.mock("next/headers", () => ({
  cookies: async () => ({
    toString: browser.header,
    set: (name: string, value: string, options: { maxAge?: number }) => {
      if (options.maxAge === 0) browser.cookies.delete(name);
      else browser.cookies.set(name, value);
      browser.maxAges.push(options.maxAge);
    },
  }),
  headers: async () => new Headers({ cookie: browser.header() }),
}));

const getTestDb = testDb();
beforeEach(() => {
  browser.cookies.clear();
  vi.mocked(getDb).mockResolvedValue(getTestDb());
});
const day = "2026-12-22";
const all = (table: typeof goals | typeof water | typeof user) =>
  getTestDb().select().from(table);

test("a new visitor can save goals and water as one guest", async () => {
  const input = { calories: "2200", waterMl: "2500", pounds: "" };
  expect(await saveGoalsAction(day, input)).toEqual({});
  expect(await addWaterAction(day, 250)).toEqual({});
  const users = await getTestDb().select().from(user);
  expect(users).toMatchObject([{ isAnonymous: true }]);
  expect(await all(goals)).toEqual([
    {
      userId: users[0].id,
      week: "2026-12-21",
      calories: 2200,
      waterMl: 2500,
      pounds: null,
    },
  ]);
  expect(await all(water)).toEqual([
    { userId: users[0].id, date: day, ml: 250 },
  ]);
});

test.each([249, 1_000_000, "250", "250; drop table water", null, NaN])(
  "only one glass at a time is accepted, not %s",
  async (ml) => {
    expect((await addWaterAction(day, ml)).error).toBeTruthy();
    expect(await all(user)).toEqual([]);
  },
);

test("bad goals or a bad day save nothing and make no guest", async () => {
  const good = { calories: 2200, waterMl: 2500, pounds: null };
  expect(
    (await saveGoalsAction(day, { ...good, calories: 1 })).error,
  ).toBeTruthy();
  expect((await saveGoalsAction("2026-02-30", good)).error).toBeTruthy();
  expect((await addWaterAction("tomorrow", 250)).error).toBeTruthy();
  expect(await all(user)).toEqual([]);
});

test("Undo with nothing saved does not make a guest", async () => {
  expect(await addWaterAction(day, -250)).toEqual({});
  expect(await all(user)).toEqual([]);
});
