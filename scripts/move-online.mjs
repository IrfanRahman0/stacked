// Copies one person's food log from this PC to their account on the live site.
// The PC's data is only read. Run it with: npm run move-online
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

export const tables = [
  "food_entries",
  "custom_foods",
  "weights",
  "water",
  "goals",
];

/** Everyone on this PC who logged food, the busiest first. */
export async function people(pc) {
  const { rows } = await pc.query(`
    select u.id, u.name, u.is_anonymous as guest, count(*)::int as foods,
      min(e.date)::text as first, max(e.date)::text as last
    from "user" u join food_entries e on e.user_id = u.id
    group by u.id order by foods desc`);
  return rows;
}

/** Copies all of it or nothing, and says how many rows arrived. */
export async function copyLog(pc, online, personId, email) {
  await online.query("begin");
  try {
    // Locked, so nothing can be logged to the account halfway through.
    const { rows } = await online.query(
      `select id from "user" where lower(email) = lower($1) and not is_anonymous for update`,
      [email.trim()],
    );
    if (!rows[0]) throw new Error("There is no account with that email.");
    const account = rows[0].id;
    const has = async (table) =>
      (
        await online.query(
          `select 1 from ${table} where user_id = $1 limit 1`,
          [account],
        )
      ).rows.length > 0;
    if ((await has("food_entries")) || (await has("custom_foods")))
      throw new Error("That account already has food, so nothing was copied.");
    // Undoing every glass leaves a day at 0, which should not beat the PC's.
    await online.query("delete from water where user_id = $1 and ml = 0", [
      account,
    ]);

    const copied = {};
    for (const table of tables) {
      copied[table] = 0;
      // Goals carry on into later weeks, so a mix would change the account's.
      if (table === "goals" && (await has(table))) continue;
      const found = await pc.query(
        `select row_to_json(t)::text as row from ${table} t where user_id = $1`,
        [personId],
      );
      const list = found.rows.map(({ row }) => ({
        ...JSON.parse(row),
        user_id: account,
      }));
      const added = await online.query(
        `insert into ${table} select * from json_populate_recordset(null::${table}, $1)
         on conflict do nothing returning 1`,
        [JSON.stringify(list)],
      );
      copied[table] = added.rows.length;
    }
    await online.query("commit");
    return copied;
  } catch (error) {
    await online.query("rollback");
    throw error;
  }
}

async function main() {
  let hidden = false;
  const screen = new Writable({
    write(text, _, done) {
      if (!hidden) process.stdout.write(text);
      done();
    },
  });
  const keyboard = createInterface({
    input: process.stdin,
    output: screen,
    terminal: true,
  });

  const site = await fetch("http://127.0.0.1:3000").catch(() => null);
  if (site) throw new Error("Stop the site on this PC first, then try again.");

  // Works on a copy, so nothing here can change the real one.
  const folder = await mkdtemp(path.join(tmpdir(), "stacked-"));
  let pc, online;
  try {
    await cp(path.join(".data", "pglite"), folder, { recursive: true });
    pc = await PGlite.create(folder);
    const found = await people(pc);
    if (!found.length) throw new Error("There is no food on this PC.");
    console.log("\nFood logs on this PC:");
    found.forEach(({ name, guest, foods, first, last }, index) =>
      console.log(
        `  ${index + 1}. ${guest ? "Guest" : name}: ${foods} foods, ${first} to ${last}`,
      ),
    );
    const pick = found[(await keyboard.question("Which number? ")) - 1];
    if (!pick) throw new Error("That number isn't in the list.");
    const email = await keyboard.question("Email of your account online: ");

    console.log("Paste the connection string from Neon and press Enter.");
    console.log("It stays hidden, so nothing will show.");
    hidden = true;
    const typed = await keyboard.question("");
    hidden = false;
    const url = /postgres(?:ql)?:\/\/[^\s'"]+/.exec(typed)?.[0];
    if (!url) throw new Error("That isn't a connection string.");

    online = new pg.Client({ connectionString: url });
    await online.connect();
    const copied = await copyLog(pc, online, pick.id, email);
    console.log("\nCopied to your account online:");
    console.log(`  ${copied.food_entries} foods logged`);
    console.log(`  ${copied.custom_foods} foods of your own`);
    console.log(`  ${copied.weights} weights`);
    console.log(`  ${copied.water} days of water`);
    console.log(`  ${copied.goals} weeks of goals`);
    console.log("Everything on this PC is still here too.");
  } finally {
    keyboard.close();
    await online?.end().catch(() => {});
    await pc?.close();
    await rm(folder, { recursive: true, force: true });
  }
}

if (import.meta.main)
  main().catch(({ code, message }) => {
    console.error(`\nNothing was copied. ${message || code}`);
    process.exitCode = 1;
  });
