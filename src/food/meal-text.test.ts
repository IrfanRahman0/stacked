import { expect, test } from "vitest";
import { parseMealText, pickServing } from "./meal-text";

const parts = (text: string) =>
  parseMealText(text)?.map(({ amount, unit, name }) => [amount, unit, name]);

test.each([
  ["2 eggs and a banana", [2, null, "eggs"], [1, null, "banana"]],
  ["Two eggs, 1.5 cups of rice", [2, null, "eggs"], [1.5, "cup", "rice"]],
  ["200g rice + 1/2 avocado", [200, "g", "rice"], [0.5, null, "avocado"]],
  [
    "1 1/2 cups oats with ½ banana",
    [1.5, "cup", "oats"],
    [0.5, null, "banana"],
  ],
  [
    "half an apple & 3 tablespoons peanut butter",
    [0.5, null, "apple"],
    [3, "tbsp", "peanut butter"],
  ],
  ["eggs and a dozen grapes", [1, null, "eggs"], [12, null, "grapes"]],
  [
    "1 mac and cheese and 2 slices of pizza",
    [1, null, "mac and cheese"],
    [2, "slice", "pizza"],
  ],
])("%s", (text, ...expected) => {
  expect(parts(text)).toEqual(expected);
});

test.each([
  "banana",
  "2 eggs",
  "mac and cheese",
  "half and half",
  "Banana, raw",
  "1 cup rice, cooked",
  "milk, 1% fat",
  "bread and an",
  "0 eggs and 1/0 bananas",
  "",
  "1 egg and ".repeat(12),
])("%j is an ordinary search", (text) => {
  expect(parseMealText(text)).toBeNull();
});

const servings = (...labels: string[]) =>
  labels.map((label) => ({
    label,
    nutrition: { calories: 1, protein: 0, carbs: 0, fat: 0 },
  }));

test.each([
  [2, null, ["1 egg", "g"], 0, 2, true],
  [2, null, ["g"], 0, 200, true],
  [200, "g", ["1 cup", "g"], 1, 200, true],
  [2, "oz", ["1 cup", "g"], 1, 56.7, true],
  [2, "cup", ["1 bowl", "1 cup, cooked", "g"], 1, 2, true],
  [3, "slice", ["2 slices (56 g)", "g"], 0, 1.5, true],
  [2, "slice", ["1 cup", "1 piece, NFS"], 1, 2, true],
  [2, "tbsp", ["1 Tablespoon", "g"], 0, 2, true],
  [2, "cup", ["1 cupcake", "g"], 0, 2, false],
  [100, "ml", ["1 cup", "g"], 0, 100, false],
])("%d %s of %j", (amount, unit, labels, serving, quantity, exact) => {
  expect(pickServing(servings(...labels), { amount, unit })).toEqual({
    serving,
    quantity: String(quantity),
    exact,
  });
});
