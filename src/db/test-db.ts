import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createDb, type Db } from "./client";

/** One in-memory database per test file, emptied before each test. */
export function testDb() {
  let db: Db;
  beforeAll(async () => {
    db = await createDb();
  });
  beforeEach(async () => {
    // cascade also empties every table that belongs to a user
    await db.execute(sql`truncate "user", verification cascade`);
  });
  afterAll(() => db.$client.close());
  return () => db;
}
