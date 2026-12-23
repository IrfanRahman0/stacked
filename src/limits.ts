import { randomUUID } from "node:crypto";
import { getIP } from "better-auth/api";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { type Db, getDb } from "@/db/client";
import { rateLimit } from "@/db/schema";

const HOUR = 60 * 60_000;
// USDA allows 1,000 requests an hour for the whole site, two for each search.
// Guests: high enough for a school or an office that shares one address.
// Resets are counted for each account, so nobody's inbox can be flooded.
const most = { search: 60, guest: 30, reset: 3 };

/** Counts something an address does, and says if it is still within the limit. */
export async function allow(
  db: Db,
  what: keyof typeof most,
  address: string,
  cost = 1,
) {
  const now = Date.now();
  const over = sql`${rateLimit.lastRequest} <= ${now}`;
  // One statement, so requests at the same moment can't slip past the count.
  const [{ count }] = await db
    .insert(rateLimit)
    .values({
      id: randomUUID(),
      key: `${what}|${address}`,
      count: cost,
      // Holds when the hour ends, so Better Auth's clean-up of old rows leaves
      // it alone until then.
      lastRequest: now + HOUR,
    })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${over} then ${cost}::integer else ${rateLimit.count} + ${cost}::integer end`,
        lastRequest: sql`case when ${over} then ${now + HOUR}::bigint else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });
  return count <= most[what];
}

/** The same, for whoever is making the current request. */
export const allowVisitor = async (what: keyof typeof most, cost?: number) =>
  allow(await getDb(), what, getIP(await headers(), {}) ?? "unknown", cost);
