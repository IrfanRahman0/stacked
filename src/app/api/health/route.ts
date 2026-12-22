import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db/client";

export async function GET() {
  // Wait for a real request, so building the site never opens the database.
  await connection();
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ status: "error" }, { status: 503 });
  }
}
