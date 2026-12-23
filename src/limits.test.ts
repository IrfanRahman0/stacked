import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createAuth } from "@/auth/auth";
import { ada, post } from "@/auth/test-helpers";
import { testDb } from "@/db/test-db";
import { allow } from "./limits";

const getTestDb = testDb();
const search = (address: string, cost?: number) =>
  allow(getTestDb(), "search", address, cost);

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

test("60 food searches an hour, then a pause, then again", async () => {
  expect(await search("1.1.1.1", 59)).toBe(true);
  expect(await search("1.1.1.1")).toBe(true);
  expect(await search("1.1.1.1")).toBe(false);
  expect(await search("2.2.2.2")).toBe(true); // someone else is not affected
  expect(await allow(getTestDb(), "guest", "1.1.1.1")).toBe(true);

  vi.setSystemTime(Date.now() + 59 * 60_000);
  expect(await search("1.1.1.1")).toBe(false); // trying again doesn't reset it
  vi.setSystemTime(Date.now() + 2 * 60_000);
  expect(await search("1.1.1.1")).toBe(true);
});

test("searches at the same moment are all counted", async () => {
  const answers = await Promise.all(
    Array.from({ length: 70 }, () => search("1.1.1.1")),
  );
  expect(answers.filter(Boolean)).toHaveLength(60);
});

test("guessing passwords is stopped after 5 tries a minute", async () => {
  const auth = createAuth(getTestDb());
  await post(auth, "/sign-up/email", { body: ada });
  const guess = () =>
    post(auth, "/sign-in/email", { body: { ...ada, password: "wrong-one" } });
  for (let i = 0; i < 5; i++) expect((await guess()).status).toBe(401);
  expect((await guess()).status).toBe(429);
  // The count is in the database, so another copy of the site knows it too.
  const other = createAuth(getTestDb());
  expect((await post(other, "/sign-in/email", { body: ada })).status).toBe(429);

  vi.setSystemTime(Date.now() + 61_000);
  expect((await post(auth, "/sign-in/email", { body: ada })).status).toBe(200);
});

test("cleaning up old password counts keeps search counts", async () => {
  expect(await search("1.1.1.1", 60)).toBe(true);
  const auth = createAuth(getTestDb());
  await post(auth, "/sign-in/email", { body: ada });
  vi.setSystemTime(Date.now() + 30 * 60_000);
  await post(auth, "/sign-in/email", { body: ada });
  expect(await search("1.1.1.1")).toBe(false);
});
