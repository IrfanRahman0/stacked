import { beforeEach, expect, test, vi } from "vitest";
import { createAuth } from "@/auth/auth";
import { getCurrentUser } from "@/auth/current-user";
import { ada, cookieFrom, post } from "@/auth/test-helpers";
import { getDb } from "@/db/client";
import { session, user, weights } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { saveWeightAction } from "./actions";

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

function save(fields: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return saveWeightAction(form);
}
const allUsers = () => getTestDb().select().from(user);
const allWeights = () => getTestDb().select().from(weights);

test("a new visitor's first save creates one guest and keeps the weight", async () => {
  expect(await save({ date: "2026-12-21", pounds: "180" })).toEqual({});
  const users = await allUsers();
  expect(users).toMatchObject([{ isAnonymous: true }]);
  expect(await allWeights()).toEqual([
    { userId: users[0].id, date: "2026-12-21", pounds: 180 },
  ]);
});

test("a guest's second save uses the same guest", async () => {
  await save({ date: "2026-12-21", pounds: "180" });
  await save({ date: "2026-12-22", pounds: "179" });
  expect(await allUsers()).toHaveLength(1);
  expect(await allWeights()).toHaveLength(2);
});

test("a logged-in user's save goes to their account", async () => {
  const res = await post(createAuth(getTestDb()), "/sign-up/email", {
    body: ada,
  });
  const [name, value] = cookieFrom(res).split(/=(.*)/);
  browser.cookies.set(name, decodeURIComponent(value));

  await save({ date: "2026-12-21", pounds: "180" });

  const users = await allUsers();
  expect(users).toMatchObject([{ email: ada.email }]);
  expect(await allWeights()).toMatchObject([{ userId: users[0].id }]);
});

test("a bad number shows an error and creates no guest", async () => {
  expect(await save({ date: "2026-12-21", pounds: "abc" })).toEqual({
    error: "Enter a weight between 0.1 and 1500 pounds.",
  });
  expect(await allUsers()).toEqual([]);
});

test("a user id sent in the form is ignored", async () => {
  await getTestDb()
    .insert(user)
    .values({ id: "victim", name: "V", email: "v@example.com" });
  await save({ date: "2026-12-21", pounds: "180", userId: "victim" });
  const [saved] = await allWeights();
  expect(saved.userId).not.toBe("victim");
});

test("saving extends the 90 days; only viewing does not", async () => {
  const day = 24 * 60 * 60 * 1000;
  const daysLeft = async () => {
    const [row] = await getTestDb().select().from(session);
    return Math.round((row.expiresAt.getTime() - Date.now()) / day);
  };
  await save({ date: "2026-12-21", pounds: "180" });
  await getTestDb()
    .update(session)
    .set({ expiresAt: new Date(Date.now() + 10 * day) });
  browser.maxAges.length = 0;

  expect(await getCurrentUser()).not.toBeNull();
  expect(await daysLeft()).toBe(10);
  expect(browser.maxAges).toEqual([]);

  await save({ date: "2026-12-22", pounds: "179" });
  expect(await daysLeft()).toBe(90);
  expect(browser.maxAges).toEqual([(90 * day) / 1000]);
});

test("someone whose login is no longer valid becomes a new guest", async () => {
  await save({ date: "2026-12-21", pounds: "180" });
  await getTestDb().delete(session);

  await save({ date: "2026-12-22", pounds: "179" });

  expect(await getCurrentUser()).toMatchObject({ isGuest: true });
});
