import { afterEach, beforeEach, expect, test, vi } from "vitest";
import examples from "./usda-example.json";
import { type Food, searchFoods } from "./usda";

const KEY = "test-key-not-real";
const request = vi.fn<typeof fetch>();
const logged = vi.spyOn(console, "error");

/** Answers like USDA, using saved real answers. */
function answerWith(name: keyof typeof examples) {
  request.mockImplementation(async (_url, init) => {
    const survey = String(init?.body).includes("Survey");
    return Response.json({
      foods: examples[name][survey ? "survey" : "branded"],
    });
  });
}

async function search(query: string): Promise<Food[]> {
  const result = await searchFoods(query);
  if (!result.ok) throw new Error("search was unavailable");
  return result.foods;
}

beforeEach(() => {
  request.mockReset();
  logged.mockReset().mockImplementation(() => {});
  vi.stubGlobal("fetch", request);
  vi.stubEnv("USDA_API_KEY", KEY);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("plain foods come before packaged ones, simplest first", async () => {
  answerWith("banana");
  const foods = await search("banana");
  expect(foods.map((f) => f.name)).toEqual([
    "Banana, raw",
    "Banana, baked",
    "Banana chips",
    "Banana nectar",
    "BANANA",
    "BANANA",
  ]);
  expect(foods[0].brand).toBeNull();
  expect(foods[4].brand).toBe("BETTER'N PEANUT BUTTER");
});

test("milk finds plain milk, not coconut milk", async () => {
  answerWith("milk");
  const names = (await search("Milk")).map((f) => f.name);
  expect(names.slice(0, 2)).toEqual(["Milk, plain", "Milk, whole"]);
});

test("white rice finds foods USDA files as 'Rice, white'", async () => {
  answerWith("white rice");
  const names = (await search("white rice")).map((f) => f.name);
  expect(names.slice(0, 2)).toEqual([
    "Rice, white, cooked, glutinous",
    "Rice, white, cooked, as ingredient",
  ]);
});

test("a food without calories is left out", async () => {
  answerWith("milk");
  const names = (await search("milk")).map((f) => f.name);
  expect(names).not.toContain("Milk, human");
});

test("bananas finds the same first result as banana", async () => {
  answerWith("banana");
  expect((await search("bananas"))[0].name).toBe("Banana, raw");
});

test.each([
  ["strawberry", "Strawberries, raw"],
  ["cookies", "Cookie, plain"],
])("%s finds %s first", async (query, name) => {
  const survey = [`${query} milk`, name].map((description) => ({
    ...examples.banana.survey[0],
    description,
  }));
  request.mockImplementation(async (_url, init) =>
    Response.json({
      foods: String(init?.body).includes("Survey") ? survey : [],
    }),
  );
  expect((await search(query))[0].name).toBe(name);
});

test("a food with missing numbers is left out without breaking the search", async () => {
  const [food] = examples.banana.survey;
  const empty = food.foodNutrients.map((n) => ({ ...n, value: null }));
  request.mockImplementation(async () =>
    Response.json({
      foods: [
        { ...food, foodNutrients: undefined },
        { ...food, foodNutrients: empty },
      ],
    }),
  );
  expect(await search("banana")).toEqual([]);
});

test("servings are worked out from 100 g, and grams come last", async () => {
  answerWith("banana");
  const { servings } = (await search("banana"))[0];
  expect(servings.map((s) => s.label)).toEqual([
    "1 banana",
    "1 slice",
    "1 cup",
    "1 cup, mashed",
    "1 linear inch",
    "g",
  ]);
  expect(servings[0].nutrition.calories).toBeCloseTo(122.22); // 126 g
  expect(servings[0].nutrition.carbs).toBeCloseTo(28.61);
  expect(servings.at(-1)!.nutrition.calories).toBeCloseTo(0.97);
});

test("packaged foods use the serving on the label", async () => {
  answerWith("cheerios");
  const labels = (await search("cheerios")).map((f) =>
    f.servings.map((s) => s.label),
  );
  expect(labels).toEqual([
    ["1 bowl (28 g)", "g"],
    ["3/4 cup (20g) (age 1-3 years)", "g"],
    ["1 pouch (26g)", "g"],
  ]);
});

test("a packaged drink is measured in ml", async () => {
  answerWith("cola");
  const [cola] = await search("cola");
  expect(cola.servings.map((s) => s.label)).toEqual(["200 ml", "ml"]);
});

test("the key is sent as a header and is not in the address", async () => {
  answerWith("banana");
  await search("banana");
  expect(request).toHaveBeenCalledTimes(2);
  for (const [url, init] of request.mock.calls) {
    expect(String(url)).not.toContain(KEY);
    expect(new Headers(init?.headers).get("x-api-key")).toBe(KEY);
    expect(init?.signal).toBeInstanceOf(AbortSignal); // gives up if USDA hangs
  }
});

test.each(["", "  ", "a".repeat(101)])(
  "does not ask USDA about %j",
  async (query) => {
    expect(await search(query)).toEqual([]);
    expect(request).not.toHaveBeenCalled();
  },
);

test("a search USDA rejects as invalid has no results", async () => {
  request.mockImplementation(async () => new Response("{}", { status: 400 }));
  expect(await search('"')).toEqual([]);
});

test.each([403, 429, 500])(
  "USDA answering %i means unavailable",
  async (status) => {
    request.mockImplementation(async () => new Response("", { status }));
    expect(await searchFoods("banana")).toEqual({ ok: false });
  },
);

test("no connection or no key means unavailable, without logging the key", async () => {
  request.mockRejectedValue(new TypeError("fetch failed"));
  expect(await searchFoods("banana")).toEqual({ ok: false });
  expect(JSON.stringify(logged.mock.calls)).not.toContain(KEY);

  vi.stubEnv("USDA_API_KEY", "");
  expect(await searchFoods("banana")).toEqual({ ok: false });
});
