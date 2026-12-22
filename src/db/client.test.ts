import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { createDb } from "./client";
import { user } from "./schema";

const ada = { id: "u1", name: "Ada", email: "ada@example.com" };

test("saves and reads a user", async () => {
  const db = await createDb();
  await db.insert(user).values(ada);
  expect(await db.select().from(user)).toMatchObject([
    { ...ada, emailVerified: false },
  ]);
});

test("rejects a second user with the same email", async () => {
  const db = await createDb();
  await db.insert(user).values(ada);
  // 23505 is PostgreSQL's code for breaking a unique rule
  await expect(
    db.insert(user).values({ ...ada, id: "u2" }),
  ).rejects.toMatchObject({ cause: { code: "23505" } });
});

test("keeps data after a restart, in a new folder with a space in its path", async () => {
  const tmp = await mkdtemp(path.join(tmpdir(), "calorie-tracker-"));
  const dir = path.join(tmp, "my data", "pglite");
  const first = await createDb(dir);
  await first.insert(user).values(ada);
  await first.$client.close();

  const second = await createDb(dir);
  expect(await second.select().from(user)).toHaveLength(1);
  await second.$client.close();
  await rm(tmp, { recursive: true, force: true });
});
