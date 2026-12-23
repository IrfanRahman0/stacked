import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { applySavedStyle, styles } from "./styles";

const css = readFileSync(
  new URL("./styles.css", import.meta.url),
  "utf8",
).replace(/\/\*[^]*?\*\//g, "");
const tones = ["front", "share", "week", "weight"];

function variables(selector: string) {
  const found = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, rule]) => rule.split(",").some((s) => s.trim() === selector))
    .flatMap(([, , body]) => [...body.matchAll(/(--[\w-]+):\s*(#\w+)/g)]);
  return Object.fromEntries(found.map(([, name, value]) => [name, value]));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one: string, two: string) {
  const [dark, light] = [luminance(one), luminance(two)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

test.each(styles.flatMap((s) => tones.map((tone) => [s.id, tone])))(
  "%s is readable in the %s colors",
  (style, tone) => {
    const base = `[data-style="${style}"]`;
    const colors = {
      ...variables(base),
      ...variables(`${base} [data-tone="${tone}"]`),
    };
    for (const [text, behind] of [
      ["--ink", "--page"],
      ["--ink", "--panel"],
      ["--on-accent", "--accent"],
      ["--on-fill", "--fill"],
      ["--on-protein", "--protein"],
      ["--on-dinner", "--dinner"],
    ])
      expect(
        contrast(colors[text], colors[behind]),
        `${text} on ${behind}`,
      ).toBeGreaterThanOrEqual(4.5);
    // Black writing sits on these, in the pie and the meal buttons.
    for (const behind of [
      "--carbs",
      "--fat",
      "--breakfast",
      "--lunch",
      "--snacks",
    ])
      expect(
        contrast("#161616", colors[behind]),
        behind,
      ).toBeGreaterThanOrEqual(4.5);
  },
);

test("no style changes a food color", () => {
  const foods = Object.keys(variables(":root"));
  expect(foods).toContain("--patty");
  for (const food of foods) expect(css.split(`${food}:`)).toHaveLength(2);
});

test.each([
  ["ember", "ember"],
  ["neon", "black"],
  [undefined, "black"],
])("a saved style of %s opens as %s", (saved, opened) => {
  const page = { documentElement: { dataset: { style: "black" } } };
  new Function("localStorage", "document", applySavedStyle)(
    { style: saved },
    page,
  );
  expect(page.documentElement.dataset.style).toBe(opened);
});

test("a browser that blocks storage still opens the page", () => {
  const blocked = new Proxy(
    {},
    {
      get: () => {
        throw new Error("blocked");
      },
    },
  );
  expect(() =>
    new Function("localStorage", "document", applySavedStyle)(blocked, {}),
  ).not.toThrow();
});
