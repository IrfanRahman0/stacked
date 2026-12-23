import { expect, test } from "vitest";
import { weekAdvice } from "./week-advice";

// Monday December 21 to Sunday December 27, with a goal of 2,000
const advice = (date: string, ...calories: number[]) =>
  weekAdvice(
    Array.from({ length: 7 }, (_, i) => ({
      date: `2026-12-${21 + i}`,
      calories: calories[i] ?? 0,
    })),
    date,
    2000,
  );

test("says nothing until the week is over its goal", () => {
  expect(advice("2026-12-22")).toBeNull();
  expect(advice("2026-12-22", 2000, 1900)).toBeNull();
  expect(advice("2026-12-23", 2500, 1500, 300)).toBeNull();
});

test("spreads a high day over the days left", () => {
  expect(advice("2026-12-22", 2500, 300)).toBe(
    "You’re 500 over so far. Finish today on goal, then average 1,900 a day through Sunday, and your week still adds up.",
  );
  expect(advice("2026-12-22", 2000, 2500)).toBe(
    "You’re 500 over so far. Average 1,900 a day through Sunday, and your week still adds up.",
  );
  expect(advice("2026-12-26", 2000, 2000, 2000, 2000, 2000, 2305)).toBe(
    "You’re 305 over so far. Eat 1,690 on Sunday, and your week still adds up.",
  );
});

test("never suggests less than 1,200 a day", () => {
  expect(advice("2026-12-25", 2000, 2000, 2000, 2000, 3600)).toContain(
    "average 1,200 a day".replace("average", "Average"),
  );
  const tooMuch = advice("2026-12-25", 2000, 2000, 2000, 2000, 3601);
  expect(tooMuch).toBe(
    "You’re 1,601 over so far. Making that up would take less than 1,200 a day, so just go back to your goal. A new week starts Monday.",
  );
});

test("a week with no days left only says how it went", () => {
  expect(advice("2026-12-27", 2300, 2000, 2000, 2000, 2000, 2000, 500)).toBe(
    "This week is 300 over your goal.",
  );
});

test("a missed day counts as on goal, and it says so", () => {
  expect(advice("2026-12-23", 2500, 0, 100)).toContain(
    "Days you didn’t log count as on goal.",
  );
});
