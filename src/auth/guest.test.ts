import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { user, weights } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { listCustomFoods, saveCustomFood } from "@/food/custom-foods";
import { addEntry, listEntries, type NewEntry } from "@/food/entries";
import { getGoals, saveGoals } from "@/goals/goals";
import { addWater, getWater } from "@/water/water";
import { listWeights, saveWeight } from "@/weights/weights";
import { createAuth } from "./auth";
import { moveGuestData } from "./move-guest-data";
import { ada, type Auth, cookieFrom, post, sessionFor } from "./test-helpers";

const getTestDb = testDb();
let auth: Auth;

beforeEach(() => {
  auth = createAuth(getTestDb());
});

async function signIn(path: string, body = {}, cookie = "") {
  const res = await post(auth, path, { body, cookie });
  expect(res.status).toBe(200);
  const newCookie = cookieFrom(res);
  const id = (await sessionFor(auth, newCookie))!.user.id;
  return { cookie: newCookie, id };
}
const newGuest = () => signIn("/sign-in/anonymous");
const day1 = { date: "2026-12-01", pounds: 180 };
const toast: NewEntry = {
  date: "2026-12-01",
  meal: "breakfast",
  name: "Toast",
  serving: "1 slice",
  quantity: 1,
  calories: 80,
  protein: 3,
  carbs: 14,
  fat: 1,
};
const day2 = { date: "2026-12-02", pounds: 175 };

test("signing up moves a guest's weights into the account", async () => {
  const db = getTestDb();
  const guest = await newGuest();
  await saveWeight(db, guest.id, day1);

  const account = await signIn("/sign-up/email", ada, guest.cookie);

  expect(await listWeights(db, account.id, day2.date)).toEqual([day1]);
  expect(await db.select().from(user).where(eq(user.id, guest.id))).toEqual([]);
});

test("logging in adds a guest's weights to the account", async () => {
  const db = getTestDb();
  const { id } = await signIn("/sign-up/email", ada);
  await saveWeight(db, id, day1);
  const guest = await newGuest();
  await saveWeight(db, guest.id, day2);

  await signIn("/sign-in/email", ada, guest.cookie);

  expect(await listWeights(db, id, day2.date)).toEqual([day1, day2]);
});

test("foods from the same day are kept from both", async () => {
  const db = getTestDb();
  const { id } = await signIn("/sign-up/email", ada);
  await addEntry(db, id, toast);
  const guest = await newGuest();
  await addEntry(db, guest.id, { ...toast, name: "Jam" });

  await signIn("/sign-in/email", ada, guest.cookie);

  const names = (await listEntries(db, id, toast.date)).map((e) => e.name);
  expect(names).toEqual(["Toast", "Jam"]);
});

test("saved foods are kept from both", async () => {
  const db = getTestDb();
  const { name, serving, calories, protein, carbs, fat } = toast;
  const food = { name, serving, calories, protein, carbs, fat };
  const { id } = await signIn("/sign-up/email", ada);
  await saveCustomFood(db, id, food);
  const guest = await newGuest();
  await saveCustomFood(db, guest.id, { ...food, name: "Jam" });

  await signIn("/sign-in/email", ada, guest.cookie);

  const names = (await listCustomFoods(db, id)).map((food) => food.name);
  expect(names).toEqual(["Jam", "Toast"]);
});

test("the account's number wins when both have the same day", async () => {
  const db = getTestDb();
  const { id } = await signIn("/sign-up/email", ada);
  await saveWeight(db, id, day1);
  const guest = await newGuest();
  await saveWeight(db, guest.id, { ...day1, pounds: 175 });

  await signIn("/sign-in/email", ada, guest.cookie);

  expect(await db.select().from(weights)).toEqual([{ userId: id, ...day1 }]);
});

const goals = { calories: 2200, waterMl: 2500, pounds: null };

test("an account's own goals and water win over the guest's", async () => {
  const db = getTestDb();
  const { id } = await signIn("/sign-up/email", ada);
  await saveGoals(db, id, "2026-12-01", goals);
  await addWater(db, id, day1.date, 250);
  const guest = await newGuest();
  await saveGoals(db, guest.id, "2026-12-22", { ...goals, calories: 1500 });
  for (const date of [day1.date, day1.date, day2.date])
    await addWater(db, guest.id, date, 250);

  await signIn("/sign-in/email", ada, guest.cookie);

  expect(await getGoals(db, id, "2026-12-22")).toEqual(goals);
  expect(await getWater(db, id, day1.date)).toBe(250);
  expect(await getWater(db, id, day2.date)).toBe(250);
});

test("an undone glass in the account does not cost the guest's water", async () => {
  const db = getTestDb();
  const { id } = await signIn("/sign-up/email", ada);
  await addWater(db, id, day1.date, 250);
  await addWater(db, id, day1.date, -250);
  const guest = await newGuest();
  await addWater(db, guest.id, day1.date, 250);
  await signIn("/sign-in/email", ada, guest.cookie);
  expect(await getWater(db, id, day1.date)).toBe(250);
});

test("a wrong password leaves the guest's data alone", async () => {
  const db = getTestDb();
  await signIn("/sign-up/email", ada);
  const guest = await newGuest();
  await saveWeight(db, guest.id, day1);

  const res = await post(auth, "/sign-in/email", {
    body: { ...ada, password: "wrong-password" },
    cookie: guest.cookie,
  });

  expect(res.status).toBe(401);
  expect(await listWeights(db, guest.id, day2.date)).toEqual([day1]);
});

test("if the move fails halfway, the guest keeps everything and can retry", async () => {
  const db = getTestDb();
  const { id } = await signIn("/sign-up/email", ada);
  await saveWeight(db, id, day1);
  const guest = await newGuest();
  await saveWeight(db, guest.id, day1);
  await saveWeight(db, guest.id, day2);
  // day2 moves, then clearing the duplicate day1 fails
  await db.execute(sql`create function fail() returns trigger language plpgsql
    as $$ begin raise exception 'broken on purpose'; end $$`);
  await db.execute(sql`create trigger broken before delete on weights
    for each row execute function fail()`);
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});

  const res = await post(auth, "/sign-in/email", {
    body: ada,
    cookie: guest.cookie,
  });
  logged.mockRestore();
  await db.execute(sql`drop function fail cascade`);

  expect(res.status).toBe(500);
  expect(res.headers.getSetCookie()).toEqual([]);
  expect(await listWeights(db, guest.id, day2.date)).toEqual([day1, day2]);
  expect((await sessionFor(auth, guest.cookie))?.user.id).toBe(guest.id);

  await signIn("/sign-in/email", ada, guest.cookie);
  expect(await listWeights(db, id, day2.date)).toEqual([day1, day2]);
});

test("the guest is deleted in the same step as the move, so no save can slip between", async () => {
  const db = getTestDb();
  const guest = await newGuest();
  const account = await signIn("/sign-up/email", ada);
  await moveGuestData(db, guest.id, account.id);
  await expect(saveWeight(db, guest.id, day1)).rejects.toThrow();
});

test("a guest can't be cut off from their data by the library's delete address", async () => {
  const guest = await newGuest();
  await saveWeight(getTestDb(), guest.id, day1);
  await post(auth, "/delete-anonymous-user", { cookie: guest.cookie });
  expect(await sessionFor(auth, guest.cookie)).not.toBeNull();
});

test("every table that belongs to a user is covered by the move", async () => {
  const db = getTestDb();
  // Adding a table for user data? Add a row for it here and move it in moveGuestData.
  const addRow: Record<string, (userId: string) => Promise<unknown>> = {
    weights: (userId) => saveWeight(db, userId, day1),
    food_entries: (userId) => addEntry(db, userId, toast),
    custom_foods: (userId) =>
      saveCustomFood(db, userId, {
        name: "Jam",
        serving: "1 jar",
        calories: 900,
        protein: 0,
        carbs: 220,
        fat: 0,
      }),
    goals: (userId) => saveGoals(db, userId, day1.date, goals),
    water: (userId) => addWater(db, userId, day1.date, 250),
  };

  const { rows } = await db.execute<{ name: string }>(sql`
    select conrelid::regclass::text as name from pg_constraint
    where contype = 'f' and confrelid = '"user"'::regclass`);
  const tables = rows
    .map((row) => row.name)
    .filter((name) => !["session", "account"].includes(name));
  expect(Object.keys(addRow).sort()).toEqual(tables.sort());

  const guest = await newGuest();
  for (const add of Object.values(addRow)) await add(guest.id);
  const account = await signIn("/sign-up/email", ada, guest.cookie);
  for (const table of tables) {
    const moved = await db.execute(
      sql`select 1 from ${sql.identifier(table)} where user_id = ${account.id}`,
    );
    expect(moved.rows, table).toHaveLength(1);
  }
});
