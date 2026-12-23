import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { Entry } from "@/food/entries";
import {
  FoodPicture,
  isPicture,
  type PictureName,
  pictures,
} from "./food-picture";

const entry = (id: number, change: Partial<Entry>): Entry => ({
  id: String(id),
  date: "2026-12-22",
  meal: "lunch",
  name: `Food ${id}`,
  serving: "1",
  quantity: 1,
  calories: 200,
  protein: 0,
  carbs: 0,
  fat: 0,
  ...change,
});
const mix = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    entry(i, [{ protein: 30 }, { fat: 15 }, { carbs: 50 }][i % 3]),
  );
const names = Object.keys(pictures) as PictureName[];
const draw = (name: PictureName, entries: Entry[]) =>
  renderToStaticMarkup(
    <FoodPicture name={name} entries={entries} goal={2000} />,
  );

test("there are ten pictures and the burger is first", () => {
  expect(names).toHaveLength(10);
  expect(names[0]).toBe("burger");
});

test.each(names)(
  "%s draws an empty day, a normal day and a full one",
  (name) => {
    const [empty, normal, full, over] = [0, 4, 10, 60].map((n) =>
      draw(name, mix(n)),
    );
    for (const html of [empty, normal, full, over])
      expect(html).not.toMatch(/NaN|undefined|Infinity|="-0"/);
    expect(empty).toContain("0 foods, 0% of your goal");
    expect(normal).toContain("4 foods, 40% of your goal");
    expect(over).toContain("60 foods, 600% of your goal");
    expect(empty).not.toContain("data-done");
    expect(normal).not.toContain("data-done");
    expect(full).toContain("data-done");
    expect(normal).toContain("<title>Food 0</title>");
  },
);

test("a food name with HTML in it stays text", () => {
  for (const name of names) {
    const html = draw(name, [
      entry(1, { name: "<img src=x onerror=alert(1)>" }),
    ]);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  }
});

test("only real picture names are accepted", () => {
  expect(isPicture("pizza")).toBe(true);
  for (const value of ["toString", "constructor", "sandwich", "", undefined])
    expect(isPicture(value)).toBe(false);
});
