import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SharePie } from "./share-pie";

const show = (protein: number, carbs: number, fat: number) =>
  renderToStaticMarkup(
    <SharePie protein={protein} carbs={carbs} fat={fat} calories={0} />,
  );

test("shares follow calories: 4 a gram for protein and carbs, 9 for fat", () => {
  const html = show(50, 25, 100 / 9); // 200, 100 and 100 calories
  expect(html.match(/\d+%/g)).toEqual([
    "50%",
    "25%",
    "25%",
    "50%",
    "25%",
    "25%",
  ]);
});

test("shown shares always add up to 100%", () => {
  const shares = show(10, 10, 40 / 9).match(/\d+%<\/b>/g)!;
  expect(shares.map(parseFloat).reduce((a, b) => a + b)).toBe(100);
});

test("one kind only draws a full circle", () => {
  const html = show(0, 30, 0);
  expect(html).toContain("<circle");
  expect(html).not.toContain("<path");
});

test("an empty day says what is needed", () => {
  const html = show(0, 0, 0);
  expect(html).not.toContain("<svg");
  expect(html).toContain("Add a food");
});

test("a drink with calories but no protein, carbs or fat gets its own words", () => {
  const html = renderToStaticMarkup(
    <SharePie protein={0} carbs={0} fat={0} calories={97} />,
  );
  expect(html).not.toContain("Add a food");
  expect(html).toContain("list no protein, carbs or fat");
});
