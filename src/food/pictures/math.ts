import type { Entry } from "@/food/entries";
import type { Nutrition } from "@/food/usda";

export type Kind = "protein" | "fat" | "carb";

/** Layers sit on this line, and a full day of them is `room` high. */
export const bottom = 262;
export const room = 186;

/** What a food mostly gives you decides which ingredient it becomes. */
export function kindOf({ calories, protein, fat }: Nutrition): Kind {
  if (calories <= 0) return "carb";
  if ((protein * 4) / calories >= 0.25) return "protein";
  return (fat * 9) / calories > 0.35 ? "fat" : "carb";
}

const eaten = (entry: Entry) => entry.calories * entry.quantity;
export const caloriesOf = (entries: Entry[]) =>
  entries.reduce((sum, entry) => sum + eaten(entry), 0);
const round = (value: number) => Math.round(value * 100) / 100;

/** The day's calories, or the goal when that is more, so nothing overflows. */
const wholeDay = (entries: Entry[], goal: number) =>
  Math.max(goal, caloriesOf(entries));

export type Layer = {
  id: string;
  name: string;
  kind: Kind;
  calories: number;
  y: number;
  height: number;
};

/** One layer per food, from the bottom up, as high as its calories. */
export function layersOf(entries: Entry[], goal: number): Layer[] {
  const scale = room / wholeDay(entries, goal);
  let sum = 0;
  return entries.flatMap((entry) => {
    const below = round(bottom - sum * scale);
    sum += eaten(entry);
    const y = round(bottom - sum * scale);
    if (y >= below) return [];
    const { id, name } = entry;
    const kind = kindOf(entry);
    return [
      { id, name, kind, calories: eaten(entry), y, height: round(below - y) },
    ];
  });
}

export type Piece = { name: string; kind: Kind; part: number };

/** `count` pieces are a full day. The newest one is still growing. */
export function piecesOf(
  entries: Entry[],
  goal: number,
  count: number,
): Piece[] {
  const one = wholeDay(entries, goal) / count;
  let sum = 0;
  const ends = entries.map((entry) => (sum += eaten(entry) / one));
  return Array.from({ length: count }, (_, i) => {
    const owner = entries[ends.findIndex((end) => end > i + 0.01)];
    const part = round(Math.min(1, sum - i));
    return owner && { name: owner.name, kind: kindOf(owner), part };
  }).filter((piece) => piece && piece.part > 0);
}
