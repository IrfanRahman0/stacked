import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { connectDb, createDb, type Db } from "./client";

/** One in-memory database per test file, emptied before each test. */
export function testDb() {
  let db: Db;
  beforeAll(async () => {
    // GitHub also runs these tests on a real PostgreSQL server.
    const url = process.env.TEST_DATABASE_URL;
    db = await (url ? connectDb(url) : createDb());
  });
  beforeEach(async () => {
    // cascade also empties every table that belongs to a user
    await db.execute(sql`truncate "user", verification, rate_limit cascade`);
  });
  afterAll(() => db.$client.close());
  return () => db;
}
