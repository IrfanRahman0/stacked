import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import type { PgliteDatabase } from "drizzle-orm/pglite";

// Both databases are PostgreSQL and take the same queries.
export type Db = PgliteDatabase & { $client: Pick<PGlite, "close"> };

declare global {
  var sharedDb: Promise<Db> | undefined;
}

/** Opens a database and brings its tables up to date. No folder means in-memory. */
export async function createDb(dataDir?: string): Promise<Db> {
  const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
  ]);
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

/** Connects to the online database. Its tables change in scripts/migrate.mjs. */
export async function connectDb(url: string): Promise<Db> {
  const [{ Pool }, { drizzle }, { attachDatabasePool }] = await Promise.all([
    import("pg"),
    import("drizzle-orm/node-postgres"),
    import("@vercel/functions"),
  ]);
  const pool = new Pool({ connectionString: url, max: 5 });
  // Without a listener, losing an idle connection would stop the whole site.
  pool.on("error", ({ message }) =>
    console.error("Lost an idle database connection:", message),
  );
  attachDatabasePool(pool);
  const db = drizzle({ client: pool });
  return Object.assign(db as unknown as PgliteDatabase, {
    $client: { close: () => pool.end() },
  });
}

/** The app's one shared connection. */
export function getDb(): Promise<Db> {
  const online = process.env.DATABASE_URL;
  // Kept on globalThis because dev reloads re-run this file, and opening the
  // same folder twice can corrupt it.
  globalThis.sharedDb ??= (
    online
      ? connectDb(online)
      : createDb(process.env.PGLITE_DIR || path.join(".data", "pglite"))
  ).catch((error) => {
    globalThis.sharedDb = undefined;
    throw error;
  });
  return globalThis.sharedDb;
}
