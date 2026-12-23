import { expect, test } from "vitest";
import { testDb } from "@/db/test-db";
import { createAuth } from "./auth";
import { errorMessage } from "./error-message";
import { ada, post } from "./test-helpers";

const getTestDb = testDb();

// Real failures from the login library, so a renamed code breaks this test.
test.each([
  [
    "/sign-in/email",
    { password: "wrong-password" },
    "Wrong email or password.",
  ],
  ["/sign-up/email", {}, "That email already has an account. Log in instead."],
  ["/sign-up/email", { password: "short" }, "Use at least 8 characters."],
  ["/sign-in/email", { email: "ada@nowhere" }, "Enter a valid email address."],
  ["/sign-up/email", { email: "ada@nowhere" }, "Enter a valid email address."],
])("%s with %o says: %s", async (path, change, message) => {
  const auth = createAuth(getTestDb());
  await post(auth, "/sign-up/email", { body: ada });
  const res = await post(auth, path, { body: { ...ada, ...change } });
  expect(res.ok).toBe(false);
  expect(errorMessage({ status: res.status, ...(await res.json()) })).toBe(
    message,
  );
});

test("too many tries", () => {
  expect(errorMessage({ status: 429 })).toBe(
    "Too many tries. Wait a minute, then try again.",
  );
});

test("anything unexpected reassures guests about their data", () => {
  expect(errorMessage({ status: 500 })).toBe(
    "Something went wrong. Nothing you saved was lost. Try logging in.",
  );
});
