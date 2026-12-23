import type { Serving } from "./usda";
import { usualQuantity } from "./what-fits";

/** One food in a typed meal: "1.5 cups of rice" is 1.5, "cup" and "rice". */
export type MealPart = { amount: number; unit: string | null; name: string };

const words: Record<string, number> = {
  "half an": 0.5,
  "half a": 0.5,
  "a dozen": 12,
  an: 1,
  a: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  "½": 0.5,
  "¼": 0.25,
  "¾": 0.75,
};
const number = String.raw`\d+\s+\d+/\d+|\d+/\d+|\d+(?:\.\d+)?`;
const amount = `(?:(?:${number})(?=\\s|[a-z])|(?:${Object.keys(words).join("|")})(?=\\s))`;

const units: Record<string, RegExp> = {
  g: /^(?:g|grams?)$/i,
  ml: /^ml$/i,
  oz: /^(?:oz|ounces?)$/i,
  lb: /^(?:lbs?|pounds?)$/i,
  kg: /^kg$/i,
  cup: /^cups?$/i,
  tbsp: /^(?:tbsp|tablespoons?)$/i,
  tsp: /^(?:tsp|teaspoons?)$/i,
  slice: /^(?:slice|piece)s?$/i, // USDA calls a slice of pizza a piece
  bowl: /^bowls?$/i,
  glass: /^glass(?:es)?$/i,
  can: /^cans?$/i,
  bottle: /^bottles?$/i,
  small: /^small$/i,
  medium: /^medium$/i,
  large: /^large$/i,
};
const grams: Record<string, number> = { g: 1, oz: 28.35, lb: 453.6, kg: 1000 };

function readAmount(text: string) {
  const known = words[text.toLowerCase()];
  if (known) return known;
  return text
    .split(/\s+/)
    .map((part) => part.split("/").map(Number))
    .reduce((sum, [top, bottom = 1]) => sum + top / bottom, 0);
}

/**
 * Splits "2 eggs and a banana" into its foods. A new food starts only where an
 * amount follows, so "mac and cheese" stays whole. Null for ordinary searches.
 */
export function parseMealText(text: string): MealPart[] | null {
  if (text.length > 100) return null;
  const pieces = text
    .trim()
    .split(
      new RegExp(
        `\\s*(?:[,;+&]|\\b(?:and|with)\\b)\\s*(?=${amount}\\s*\\S)`,
        "i",
      ),
    );
  if (pieces.length < 2) return null;
  const parts = pieces.map((piece) => {
    const [start] = piece.match(new RegExp(`^${amount}`, "i")) ?? [""];
    const rest = piece.slice(start.length).trim();
    const [, first, after] = rest.match(/^(\S+)\s+(?:of\s+)?(.+)$/i) ?? [];
    const unit = Object.keys(units).find((unit) => units[unit].test(first));
    return {
      amount: start ? readAmount(start) : 1,
      unit: unit ?? null,
      name: unit ? after : rest,
    };
  });
  const usable = parts.every(
    ({ amount, name }) => amount > 0 && amount <= 10_000 && name,
  );
  return usable ? parts : null;
}

/** The serving that matches the unit. Not exact means the user should check. */
export function pickServing(
  servings: Serving[],
  { amount, unit }: Pick<MealPart, "amount" | "unit">,
) {
  const picked = (serving: number, quantity: number, exact = true) => ({
    serving,
    quantity: String(Math.round(quantity * 100) / 100),
    exact,
  });
  if (unit) {
    const weighed = unit in grams;
    const index = servings.findIndex(({ label }) =>
      weighed || unit === "ml"
        ? label === (weighed ? "g" : "ml")
        : label.split(/[^a-z]+/i).some((word) => units[unit].test(word)),
    );
    if (index >= 0) {
      if (weighed) return picked(index, amount * grams[unit]);
      // "2 slices (56 g)" is one serving, so 3 slices are 1.5 of it
      const [size] =
        servings[index].label.match(new RegExp(`^(?:${number})(?=\\s)`)) ?? [];
      return picked(index, amount / ((size && readAmount(size)) || 1));
    }
  }
  return picked(0, amount * usualQuantity(servings[0].label), !unit);
}
