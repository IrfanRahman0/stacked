import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

export type Db = Awaited<ReturnType<typeof createDb>>;

declare global {
  var sharedDb: Promise<Db> | undefined;
}

/** Opens a database and brings its tables up to date. No folder means in-memory. */
export async function createDb(dataDir?: string) {
  if (dataDir) await mkdir(dataDir, { recursive: true });
  const client = await PGlite.create(dataDir);
  try {
    const db = drizzle({ client });
    await migrate(db, { migrationsFolder: "drizzle" });
    return db;
  } catch (error) {
    await client.close();
    throw error;
  }
}

/** The app's one shared connection. */
export function getDb(): Promise<Db> {
  // Kept on globalThis because dev reloads re-run this file, and opening the
  // same folder twice can corrupt it.
  globalThis.sharedDb ??= createDb(
    process.env.PGLITE_DIR || path.join(".data", "pglite"),
  ).catch((error) => {
    globalThis.sharedDb = undefined;
    throw error;
  });
  return globalThis.sharedDb;
}
