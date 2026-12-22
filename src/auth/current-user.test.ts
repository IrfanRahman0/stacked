import { beforeEach, expect, test, vi } from "vitest";
import { getDb } from "@/db/client";
import { testDb } from "@/db/test-db";
import { createAuth } from "./auth";
import { getCurrentUser } from "./current-user";
import { cookieFrom, post } from "./test-helpers";

vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));

// Right after a save, Next.js redraws the page with up-to-date cookies() but
// the old headers(), as it does here.
const browser = vi.hoisted(() => ({ cookie: "" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ toString: () => browser.cookie, set: () => {} }),
}));

const getTestDb = testDb();
beforeEach(() => {
  browser.cookie = "";
  vi.mocked(getDb).mockResolvedValue(getTestDb());
});

test("a guest is recognised in the same request that created them", async () => {
  const res = await post(createAuth(getTestDb()), "/sign-in/anonymous");
  browser.cookie = cookieFrom(res);
  expect(await getCurrentUser()).toMatchObject({ isGuest: true });
});

test("a visitor with no cookie is nobody", async () => {
  expect(await getCurrentUser()).toBeNull();
});
