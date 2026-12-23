import { expect, test } from "vitest";
import { whatFits } from "./what-fits";

const food = (name: string, calories: number, serving = "1 bowl") => ({
  id: name,
  name,
  serving,
  calories,
  protein: 0,
  carbs: 0,
  fat: 0,
});
const names = (left: number, ...foods: ReturnType<typeof food>[]) =>
  whatFits(foods, left).map(({ name }) => name);

test("the foods that fit, biggest first, at most five", () => {
  const foods = [100, 600, 300, 200, 500, 400, 501].map((calories) =>
    food(`${calories}`, calories),
  );
  expect(names(500, ...foods)).toEqual(["500", "400", "300", "200", "100"]);
  expect(names(5000, ...foods)).toHaveLength(5);
  expect(names(0, ...foods)).toEqual([]);
});

test("foods in grams count as 100 g, and water-like foods are left out", () => {
  expect(names(250, food("Rice", 3, "g"), food("Soup", 2, "ml"))).toEqual([
    "Soup",
  ]);
  expect(names(250, food("Tea", 0))).toEqual([]);
});
