import { access, cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "./client";

let tmp: string;

beforeEach(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), "calorie-tracker-"));
  vi.stubEnv("PGLITE_DIR", path.join(tmp, "shared"));
  globalThis.sharedDb = undefined;
});

afterEach(async () => {
  await (await globalThis.sharedDb)?.$client.close();
  vi.unstubAllEnvs();
  await rm(tmp, { recursive: true, force: true });
});

test("simultaneous callers share one connection", async () => {
  const [a, b] = await Promise.all([getDb(), getDb()]);
  expect(a).toBe(b);
});

test("a failed open is retried on the next call", async () => {
  const file = path.join(tmp, "not-a-folder");
  await writeFile(file, "");
  vi.stubEnv("PGLITE_DIR", path.join(file, "db"));
  await expect(getDb()).rejects.toThrow();

  vi.stubEnv("PGLITE_DIR", path.join(tmp, "shared"));
  await expect(getDb()).resolves.toBeDefined();
});

test("a blank PGLITE_DIR still saves to disk", async () => {
  const project = process.cwd();
  await cp("drizzle", path.join(tmp, "drizzle"), { recursive: true });
  vi.stubEnv("PGLITE_DIR", "");
  process.chdir(tmp); // so the default folder is not the real database
  try {
    await (await getDb()).$client.close();
    globalThis.sharedDb = undefined;
    await access(path.join(tmp, ".data", "pglite", "PG_VERSION"));
  } finally {
    process.chdir(project);
  }
});
