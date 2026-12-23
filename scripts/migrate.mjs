// Brings the online database's tables up to date. Runs once for each release.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set, so there is no database to update.");
  process.exit(1);
}
const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
  console.log("The database is up to date.");
} catch (error) {
  // Only the reason: the full error can hold the address and its password.
  const reason = error.cause ?? error;
  console.error("Database update failed:", reason.code, reason.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
