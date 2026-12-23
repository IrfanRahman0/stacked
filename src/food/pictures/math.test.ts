import { expect, test } from "vitest";
import type { Entry } from "@/food/entries";
import { bottom, kindOf, layersOf, piecesOf, room } from "./math";

const food = (calories: number, protein = 0, carbs = 0, fat = 0) => ({
  calories,
  protein,
  carbs,
  fat,
});
let id = 0;
const entry = (calories: number, change: Partial<Entry> = {}): Entry => ({
  ...food(calories),
  id: String(id++),
  date: "2026-12-22",
  meal: "lunch",
  name: `Food ${id}`,
  serving: "1",
  quantity: 1,
  ...change,
});

test("chicken is protein, peanut butter is fat, a banana is carb", () => {
  expect(kindOf(food(165, 31, 0, 3.6))).toBe("protein");
  expect(kindOf(food(190, 7, 7, 16))).toBe("fat");
  expect(kindOf(food(105, 1.3, 27, 0.4))).toBe("carb");
});

test("a food with 0 calories is a carb with no layer and no piece", () => {
  expect(kindOf(food(0))).toBe("carb");
  expect(layersOf([entry(0)], 2000)).toEqual([]);
  expect(piecesOf([entry(0)], 2000, 8)).toEqual([]);
});

const height = (entries: Entry[], goal: number) =>
  layersOf(entries, goal).reduce((sum, layer) => sum + layer.height, 0);

test("layers add up to the share of the goal and never pass the top", () => {
  expect(height([entry(300), entry(350, { quantity: 2 })], 2000)).toBeCloseTo(
    room / 2,
  );
  expect(height([entry(2000)], 2000)).toBeCloseTo(room);
  expect(height([entry(4000), entry(2000)], 2000)).toBeCloseTo(room);
  const many = layersOf(
    Array.from({ length: 60 }, () => entry(100)),
    2000,
  );
  expect(many).toHaveLength(60);
  expect(many[59].y).toBeCloseTo(bottom - room);
});

test("adding a food never changes the kind or order of the ones below it", () => {
  const before = [entry(300, { protein: 30 }), entry(200, { fat: 20 })];
  const layers = layersOf([...before, entry(100)], 2000);
  expect(layers.slice(0, 2)).toEqual(layersOf(before, 2000));
  expect(layers[2].y).toBeLessThan(layers[1].y);
});

test("pieces fill from the first up, and the newest is partly grown", () => {
  const eggs = entry(300, { protein: 25 });
  const toast = entry(75, { quantity: 2 });
  const pieces = piecesOf([eggs, toast], 1600, 8); // 200 calories a piece
  expect(pieces.map((p) => [p.name, p.kind, p.part])).toEqual([
    [eggs.name, "protein", 1],
    [eggs.name, "protein", 1],
    [toast.name, "carb", 0.25],
  ]);
});

test("pieces never outnumber the picture's places", () => {
  expect(piecesOf([entry(1600)], 1600, 8)).toHaveLength(8);
  expect(piecesOf([entry(9000), entry(300)], 1600, 8)).toHaveLength(8);
});
