import { expect, test } from "vitest";
import { shiftDate } from "@/dates";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { addEntry, type NewEntry } from "./entries";
import { getHistory } from "./history";

const getTestDb = testDb();
const today = "2026-12-22";
const food: NewEntry = {
  date: today,
  meal: "breakfast",
  name: "Oats",
  serving: "1 bowl",
  quantity: 1,
  calories: 100,
  protein: 0,
  carbs: 0,
  fat: 0,
};
async function start() {
  await getTestDb()
    .insert(user)
    .values(["u1", "u2"].map((id) => ({ id, name: id, email: `${id}@a.com` })));
}
const eat = (change: Partial<NewEntry> = {}, userId = "u1") =>
  addEntry(getTestDb(), userId, { ...food, ...change });
const history = (date = today) => getHistory(getTestDb(), "u1", date);

test("84 days, oldest first, each with its total and biggest meal", async () => {
  await start();
  await eat();
  await eat({ meal: "dinner", calories: 60, quantity: 2 });
  await eat({ date: shiftDate(today, -83), meal: "snacks", calories: 0 });
  await eat({ date: shiftDate(today, -84) });
  await eat({ date: shiftDate(today, 1) });
  await eat({ date: shiftDate(today, -5) }, "u2");
  const { days } = await history();
  expect(days).toHaveLength(84);
  expect(days[0]).toEqual({ date: "2026-09-30", calories: 0, meal: "snacks" });
  expect(days[83]).toEqual({ date: today, calories: 220, meal: "dinner" });
  expect(days.filter(({ meal }) => meal)).toHaveLength(2);
});

test("the streak ends at a gap, and today can still be empty", async () => {
  await start();
  expect((await history()).streak).toBe(0);
  for (const ago of [1, 2, 3, 5, 6])
    await eat({ date: shiftDate(today, -ago) });
  await eat({ date: shiftDate(today, -4) }, "u2");
  expect((await history()).streak).toBe(3);
  await eat();
  await eat();
  expect((await history()).streak).toBe(4);
  expect((await history(shiftDate(today, 2))).streak).toBe(0);
});

test("a streak can be longer than the days shown", async () => {
  await start();
  await Promise.all(
    Array.from({ length: 200 }, (_, ago) =>
      eat({ date: shiftDate(today, -ago) }),
    ),
  );
  expect((await history()).streak).toBe(200);
});

test("months average only the days logged, for the last six months", async () => {
  await start();
  await eat({ calories: 1000 });
  await eat({ calories: 1000, meal: "lunch" });
  await eat({ date: "2026-12-01", calories: 1000 });
  await eat({ date: "2026-07-01", calories: 1800 });
  await eat({ date: "2026-06-30" });
  expect((await history()).months).toEqual([
    { month: "2026-07-01", calories: 1800 },
    { month: "2026-12-01", calories: 1500 },
  ]);
});

test("the five foods logged most often in the 84 days", async () => {
  await start();
  for (const [name, times] of Object.entries({
    A: 1,
    B: 3,
    C: 2,
    D: 2,
    E: 2,
    F: 2,
  }))
    for (let n = 0; n < times; n++) await eat({ name });
  for (let n = 0; n < 4; n++) await eat({ name: "Old", date: "2026-08-01" });
  await eat({ name: "Theirs" }, "u2");
  expect((await history()).mostEaten).toEqual([
    { name: "B", times: 3 },
    { name: "C", times: 2 },
    { name: "D", times: 2 },
    { name: "E", times: 2 },
    { name: "F", times: 2 },
  ]);
});
