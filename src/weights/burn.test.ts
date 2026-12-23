import { expect, test } from "vitest";
import { shiftDate } from "@/dates";
import { estimateBurn } from "./burn";

const today = "2026-12-28"; // so the 28 days start on December 1
const ago = (days: number) => shiftDate(today, -days);
const weights = (...pairs: [number, number][]) =>
  pairs.map(([days, pounds]) => ({ date: ago(days), pounds }));
const eating = (calories: number, skip: number[] = []) =>
  Array.from({ length: 84 }, (_, i) => 83 - i).map((days) => ({
    date: ago(days),
    calories: skip.includes(days) ? 0 : calories,
    meal: skip.includes(days) ? null : ("lunch" as const),
  }));
// Loses 3 pounds in 21 days: 500 calories a day less than was burned
const losing = weights([21, 183], [14, 182], [7, 181], [0, 180]);

test("adds what the weight change says to what was eaten", () => {
  expect(estimateBurn(losing, eating(2000)).calories).toBe(2500);
  const steady = weights([20, 180], [12, 180], [5, 180], [0, 180]);
  expect(estimateBurn(steady, eating(2210)).calories).toBe(2200);
  const gaining = losing.map((w) => ({ ...w, pounds: 363 - w.pounds }));
  expect(estimateBurn(gaining, eating(3000)).calories).toBe(2500);
});

test("leaves out the last day, which isn't finished, and days not logged", () => {
  const days = eating(2000, [3, 9]);
  days[83].calories = 100;
  expect(estimateBurn(losing, days).calories).toBe(2500);
});

test("waits for enough weights, enough time and enough food", () => {
  for (const [w, days] of [
    [[], eating(2000)],
    [losing.slice(1), eating(2000)],
    [weights([19, 183], [14, 182], [7, 181], [0, 180]), eating(2000)],
    [weights([60, 190], [50, 189], [40, 188], [30, 187]), eating(2000)],
    [losing, eating(2000, [1, 2, 3, 4, 5])],
  ] as const)
    expect(estimateBurn([...w], days).calories).toBeNull();
  expect(estimateBurn(losing.slice(2), eating(2000, [1]))).toEqual({
    calories: null,
    unlikely: false,
    weights: 2,
    days: 27,
  });
});

test("numbers no one could burn are not shown", () => {
  const typo = weights([21, 280], [14, 182], [7, 181], [0, 180]);
  expect(estimateBurn(typo, eating(2000))).toMatchObject({
    calories: null,
    unlikely: true,
  });
});
