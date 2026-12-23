import { inspect } from "node:util";
import { sql } from "drizzle-orm";
import { expect, test, vi } from "vitest";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { hideValuesInLogs, withoutValues } from "./safe-log";

const getTestDb = testDb();
// The line break and "at" try to look like the end of the values.
const secret = "secret-token\n    at secret-line";

async function failedInsert() {
  const row = { id: secret, name: "Ada", email: "private@example.com" };
  await getTestDb().insert(user).values(row).onConflictDoNothing();
  return getTestDb()
    .insert(user)
    .values(row)
    .catch((error) => error);
}

test("a failed query is logged without what the person entered", async () => {
  const error = await failedInsert();
  expect(inspect(error)).toContain("private@example.com"); // the danger is real

  for (const logged of [error, new Error("Page failed", { cause: error })]) {
    const text = inspect(withoutValues(logged));
    expect(text).not.toMatch(/secret|private|Ada/);
    // What is needed to fix it is still there.
    expect(text).toContain("insert into");
    expect(text).toContain("23505");
    expect(text).toContain("user_pkey");
    expect(text).toContain("safe-log.test.ts");
  }
});

test("an error already turned into text is cleaned too", async () => {
  const error = await failedInsert();
  expect(withoutValues(error.stack)).not.toMatch(/secret|private/);
  expect(withoutValues(error.message)).toContain("insert into");
});

test("a value the database could not read is not repeated", async () => {
  const error = await getTestDb()
    .execute(sql`select ${"private-date"}::date`)
    .catch((error) => error);
  expect(inspect(withoutValues(error))).not.toContain("private-date");
});

test("other errors are logged as they are", () => {
  const error = new Error("Something else");
  expect(withoutValues(error)).toBe(error);
  expect(withoutValues("Ready")).toBe("Ready");
});

test("everything sent to the error log is cleaned", async () => {
  const error = await failedInsert();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  hideValuesInLogs();
  console.error("Failed", error);
  expect(log.mock.calls[0][0]).toBe("Failed");
  expect(inspect(log.mock.calls)).not.toMatch(/secret|private/);
  vi.restoreAllMocks();
});
