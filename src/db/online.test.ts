import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "./client";
import { user } from "./schema";
import { startTestServer } from "./test-server";

const run = promisify(execFile);
const migrate = (env: Record<string, string>) =>
  run(process.execPath, ["scripts/migrate.mjs"], {
    env: { ...process.env, ...env },
  });

let server: Awaited<ReturnType<typeof startTestServer>>;
let tmp: string;

beforeEach(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), "calorie-tracker-"));
  server = await startTestServer();
  vi.stubEnv("DATABASE_URL", server.url);
  vi.stubEnv("PGLITE_DIR", path.join(tmp, "local"));
  globalThis.sharedDb = undefined;
});

afterEach(async () => {
  await (await globalThis.sharedDb)?.$client.close();
  vi.unstubAllEnvs();
  await server.stop();
  await rm(tmp, { recursive: true, force: true });
});

test("a release sets up the tables, and the site then uses them", async () => {
  await migrate({ DATABASE_URL: server.url });
  await migrate({ DATABASE_URL: server.url }); // a second release changes nothing
  const db = await getDb();
  await db.insert(user).values({ id: "u1", name: "Ada", email: "a@a.com" });
  const { rows } = await server.database.query(`select name from "user"`);
  expect(rows).toEqual([{ name: "Ada" }]);
  expect(await readdir(tmp)).toEqual([]); // nothing was saved on this computer
});

test("the site itself never changes the online tables", async () => {
  await getDb();
  const { rows } = await server.database.query(
    "select 1 from information_schema.tables where table_name = 'user'",
  );
  expect(rows).toEqual([]);
});

test("a release that can't reach the database fails without showing its address", async () => {
  const wrong = server.url.replace(String(server.port), "1");
  const failure = await migrate({ DATABASE_URL: wrong }).catch((e) => e);
  expect(failure.code).toBe(1);
  expect(failure.stdout + failure.stderr).toContain("ECONNREFUSED");
  expect(failure.stdout + failure.stderr).not.toContain("not-a-real-password");
  const missing = await migrate({ DATABASE_URL: "" }).catch((e) => e);
  expect(missing.code).toBe(1);
  expect(missing.stderr).toContain("DATABASE_URL is not set");
});
