import { beforeEach, expect, test } from "vitest";
import { account, user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { createAuth } from "./auth";
import { ada, type Auth, cookieFrom, post, sessionFor } from "./test-helpers";

const getTestDb = testDb();
let auth: Auth;

beforeEach(() => {
  auth = createAuth(getTestDb());
});

test("signing up logs you in", async () => {
  const res = await post(auth, "/sign-up/email", { body: ada });
  expect(res.status).toBe(200);
  const session = await sessionFor(auth, cookieFrom(res));
  expect(session?.user.email).toBe(ada.email);
});

test("the password is not stored as text", async () => {
  await post(auth, "/sign-up/email", { body: ada });
  const [row] = await getTestDb().select().from(account);
  expect(row.password).toBeTruthy();
  expect(JSON.stringify(row)).not.toContain(ada.password);
});

test("the login cookie is hidden from page scripts and lasts 90 days", async () => {
  const res = await post(auth, "/sign-up/email", { body: ada });
  const cookie = res.headers.get("set-cookie");
  expect(cookie).toContain("HttpOnly");
  expect(cookie).toContain("SameSite=Lax");
  expect(cookie).toContain("Max-Age=7776000");
});

test("a wrong password is refused", async () => {
  await post(auth, "/sign-up/email", { body: ada });
  const res = await post(auth, "/sign-in/email", {
    body: { ...ada, password: "wrong-password" },
  });
  expect(res.status).toBe(401);
  expect(res.headers.getSetCookie()).toEqual([]);
});

test("the same email cannot sign up twice, in any letter case", async () => {
  await post(auth, "/sign-up/email", { body: ada });
  const res = await post(auth, "/sign-up/email", {
    body: { ...ada, email: "Ada@Example.com" },
  });
  expect(res.status).toBe(422);
  expect(await getTestDb().select().from(user)).toHaveLength(1);
});

test("a password under 8 characters is refused", async () => {
  const res = await post(auth, "/sign-up/email", {
    body: { ...ada, password: "short12" },
  });
  expect(res.status).toBe(400);
  expect(await getTestDb().select().from(user)).toEqual([]);
});

test("logging out ends the session", async () => {
  const cookie = cookieFrom(await post(auth, "/sign-up/email", { body: ada }));
  await post(auth, "/sign-out", { cookie });
  expect(await sessionFor(auth, cookie)).toBeNull();
});

test("a request from another website is refused", async () => {
  const cookie = cookieFrom(await post(auth, "/sign-up/email", { body: ada }));
  const res = await post(auth, "/sign-out", {
    cookie,
    origin: "https://evil.example",
  });
  expect(res.status).toBe(403);
  expect(await sessionFor(auth, cookie)).not.toBeNull();
});
