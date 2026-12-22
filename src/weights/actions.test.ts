import { beforeEach, expect, test, vi } from "vitest";
import { createAuth } from "@/auth/auth";
import { ada, cookieFrom, post } from "@/auth/test-helpers";
import { getDb } from "@/db/client";
import { user, weights } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { saveWeightAction } from "./actions";

vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));
vi.mock("next/cache", () => ({ refresh: () => {} }));

// Stands in for the visitor's browser: remembers cookies between saves.
const browser = vi.hoisted(() => ({ cookies: new Map<string, string>() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    set: (name: string, value: string) => browser.cookies.set(name, value),
  }),
  headers: async () =>
    new Headers({
      cookie: [...browser.cookies]
        .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
        .join("; "),
    }),
}));

const getTestDb = testDb();
beforeEach(() => {
  browser.cookies.clear();
  vi.mocked(getDb).mockResolvedValue(getTestDb());
});

function save(fields: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return saveWeightAction({}, form);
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
