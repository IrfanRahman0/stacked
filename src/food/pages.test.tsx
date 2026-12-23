import { isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/auth/current-user";
import { shiftDate } from "@/dates";
import { getDb } from "@/db/client";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { saveGoals } from "@/goals/goals";
import { addWater } from "@/water/water";
import { saveWeight } from "@/weights/weights";
import { saveCustomFood } from "./custom-foods";
import { DayLog } from "./day-log";
import { addEntry, type NewEntry } from "./entries";
import { HistorySections } from "./history-sections";
import { MealResults } from "./meal-results";
import { parseMealText } from "./meal-text";
import { SearchResults } from "./search-results";
import { searchFoods } from "./usda";

vi.mock("@/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
const cookie = vi.hoisted(() => ({ food: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => cookie.food && { value: cookie.food } }),
  headers: async () => new Headers(),
}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("./usda", async (original) => ({
  ...(await original<typeof import("./usda")>()),
  searchFoods: vi.fn(),
}));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));

const getTestDb = testDb();
const date = "2026-12-01";
const text = (html: string) =>
  html
    .replace(/<title>.*?<\/title>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
const day = async () => renderToStaticMarkup(await DayLog({ date }));
const results = async (query: string) =>
  renderToStaticMarkup(await SearchResults({ query, date, meal: "lunch" }));

beforeEach(() => {
  vi.mocked(getDb).mockResolvedValue(getTestDb());
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  cookie.food = undefined;
});

test("an empty day says so and offers to add to every meal", async () => {
  const html = await day();
  expect(html).toContain("Nothing logged yet.");
  expect(html).toContain('href="/?date=2026-11-30"');
  expect(html).toContain('href="/?date=2026-12-02"');
  for (const meal of ["breakfast", "lunch", "dinner", "snacks"])
    expect(html).toContain(`href="/add?date=${date}&amp;meal=${meal}"`);
});

const banana: NewEntry = {
  date,
  meal: "breakfast",
  name: "Banana, raw",
  serving: "1 banana",
  quantity: 2,
  calories: 122.22,
  protein: 0.93,
  carbs: 28.61,
  fat: 0.36,
};
async function logIn() {
  await getTestDb()
    .insert(user)
    .values({ id: "u1", name: "Ada", email: "ada@example.com" });
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: "u1",
    name: "Ada",
    isGuest: false,
  });
}
const eat = (calories: number, change: Partial<NewEntry> = {}) =>
  addEntry(getTestDb(), "u1", { ...banana, quantity: 1, calories, ...change });

test("the day shows its foods and totals", async () => {
  await logIn();
  await addEntry(getTestDb(), "u1", banana);
  await addEntry(getTestDb(), "u1", { ...banana, meal: "dinner", quantity: 1 });

  const html = await day();
  expect(text(html)).toContain("367 of 2,000");
  expect(text(html)).toContain("Protein 3 g Carbs 86 g Fat 1 g");
  expect(text(html)).toContain("244");
  expect(html).toContain('aria-label="Delete Banana, raw from dinner"');
  expect(html).not.toContain("Nothing logged yet.");
});

test("a meal can be saved once it has two foods", async () => {
  await logIn();
  await eat(100);
  expect(await day()).not.toContain("Save as a meal");
  await eat(100, { meal: "lunch" });
  expect(await day()).not.toContain("Save as a meal");
  await eat(100);
  expect((await day()).split(">Save as a meal<")).toHaveLength(2);
});

test("a new visitor sees the page with the starting goals", async () => {
  const html = text(await day());
  expect(html).toContain("2,000 calories left");
  expect(html).toContain("0 of 2 liters");
  expect(html).toContain("0 of 14,000");
});

test.each([
  [854, "1,146 calories left"],
  [2000, "0 calories left"],
  [2123, "123 calories over"],
])("after %i calories it says %s", async (calories, words) => {
  await logIn();
  await eat(calories);
  expect(text(await day())).toContain(words);
});

test("the daily bar gives each meal its share, and stops at full", async () => {
  await logIn();
  await eat(3000);
  await eat(1000, { meal: "snacks" });
  const html = await day();
  expect(html).toContain('style="width:75%;background:var(--breakfast)"');
  expect(html).toContain('style="width:25%;background:var(--snacks)"');
  expect(text(html)).toContain("4,000 of 2,000");
});

test("the week and the goals saved for it are used", async () => {
  await logIn();
  await saveGoals(getTestDb(), "u1", date, {
    calories: 2200,
    waterMl: 2500,
    pounds: null,
  });
  await eat(9000, { date: "2026-11-30" });
  await eat(9000);
  for (let glass = 0; glass < 5; glass++)
    await addWater(getTestDb(), "u1", date, 250);
  const html = await day();
  expect(text(html)).toContain("18,000 of 15,400");
  expect(text(html)).toContain("2,600 over");
  expect(html).toContain('style="width:100%;background:var(--fill)"');
  expect(text(html)).toContain("1.25 of 2.5 liters");
  expect(text(html)).toContain("5 of 10 glasses, 250 ml each");
});

test("the picked food is drawn, and a made-up one falls back to the burger", async () => {
  cookie.food = "pizza";
  expect(await day()).toContain("A pizza with 0 foods");
  cookie.food = "__proto__";
  expect(await day()).toContain("A burger with 0 foods");
});

test("search results show the food, its brand and its servings", async () => {
  const nutrition = { calories: 100, protein: 1, carbs: 2, fat: 3 };
  vi.mocked(searchFoods).mockResolvedValue({
    ok: true,
    foods: [
      {
        id: 1,
        name: "Cheerios Cereal",
        brand: "Cheerios",
        servings: [{ label: "1 bowl (28 g)", nutrition }],
      },
    ],
  });
  const html = text(await results("cheerios"));
  expect(html).toContain("Cheerios Cereal (Cheerios)");
  expect(html).toContain("1 bowl (28 g)");
  expect(html).toContain("100 calories");
});

test("says when nothing was found", async () => {
  vi.mocked(searchFoods).mockResolvedValue({ ok: true, foods: [] });
  expect(await results("zzz")).toContain("No foods found for “zzz”.");
});

test("says when USDA is unavailable", async () => {
  vi.mocked(searchFoods).mockResolvedValue({ ok: false });
  expect(await results("egg")).toContain(
    "Food search isn&#x27;t available right now. Your log still works.",
  );
});

test("the history says what is needed, then shows all four parts", async () => {
  const html = async () =>
    renderToStaticMarkup(await HistorySections({ date }));
  expect(await html()).toContain("Add a food to start your history.");
  await logIn();
  expect(await html()).toContain("Add a food to start your history.");
  await eat(1500);
  await eat(300, { meal: "lunch" });
  await eat(600, { date: "2026-11-30" });
  const shown = await html();
  expect(shown.match(/class="none"/g)).toHaveLength(82);
  expect(shown).toContain("Tuesday, December 1: 1,800 calories");
  expect(text(shown)).toContain("Logged 2 of 84 days");
  expect(text(shown)).toContain("Streak 2 days");
  expect(text(shown)).toMatch(/Banana, raw 3 times/);
  expect(text(shown)).toMatch(/November 600 December 1,800/);
});

test("no two neighbors on the page share a key", async () => {
  await logIn();
  await eat(100);
  function check(node: ReactNode) {
    if (Array.isArray(node)) {
      const keys = node.flatMap((child) =>
        isValidElement(child) && child.key !== null ? [child.key] : [],
      );
      expect(keys).toEqual([...new Set(keys)]);
      node.forEach(check);
    } else if (isValidElement<{ children?: ReactNode }>(node))
      check(node.props.children);
  }
  check(await DayLog({ date }));
  check(await HistorySections({ date }));
});

test("what still fits comes from saved and logged foods", async () => {
  expect(text(await day())).toContain("Log or save some foods first");
  await logIn();
  await saveCustomFood(getTestDb(), "u1", {
    ...banana,
    name: "My rice",
    calories: 1500,
  });
  await eat(400, { date: "2026-11-30", name: "Soup" });
  await eat(900, { date: "2026-11-30", name: "Pie" });
  expect(await day()).toMatch(/Add My rice.*Add Pie.*Add Soup/);
  await eat(1500, { name: "Lunch" });
  const html = await day();
  expect(html).toContain('aria-label="Add Soup"');
  expect(html).not.toContain('aria-label="Add Pie"');
  await eat(400);
  expect(text(await day())).toContain(
    "None of your usual foods fit in 100 calories.",
  );
  await eat(100);
  expect(text(await day())).toContain("You’ve reached your goal for this day.");
});

test("a high day shows how the week still adds up", async () => {
  await logIn();
  await eat(2500, { date: "2026-11-30" });
  await eat(100);
  expect(text(await day())).toContain(
    "then average 1,900 a day through Sunday",
  );
});

const nutrition = { calories: 70, protein: 6, carbs: 0, fat: 5 };
const usda = (name: string) => ({
  id: 1,
  name,
  brand: null,
  servings: [{ label: "1 whole", nutrition }],
});
const typed = async (text: string) =>
  renderToStaticMarkup(
    await MealResults({ parts: parseMealText(text)!, date, meal: "lunch" }),
  );

test("a typed meal finds each food, with the user's own food first", async () => {
  await logIn();
  await saveCustomFood(getTestDb(), "u1", { ...banana, name: "Bananas" });
  await saveCustomFood(getTestDb(), "u1", { ...banana, name: "Banana cake" });
  vi.mocked(searchFoods).mockImplementation(async (name) => ({
    ok: true,
    foods: name === "zzz" ? [] : [usda(`USDA ${name}`)],
  }));
  const html = await typed("2 eggs and a banana and 3 zzz");
  expect(html).toMatch(/USDA eggs.*Bananas.*USDA banana/);
  expect(html).not.toContain("Banana cake");
  expect(text(html)).toContain("Nothing found for “zzz”.");
  expect(text(html)).toContain("140 calories");
  expect(text(html)).toContain("Add 2 foods");
});

test("a typed meal says when USDA is unavailable", async () => {
  vi.mocked(searchFoods).mockResolvedValue({ ok: false });
  expect(await typed("2 eggs and a banana")).toContain("Your log still works.");
});

test("the calorie burn says what it needs, then shows", async () => {
  await logIn();
  await eat(2000);
  const html = async () =>
    text(renderToStaticMarkup(await HistorySections({ date })));
  expect(await html()).toContain("So far: 0 weights and 1 day of food.");
  for (let ago = 1; ago <= 21; ago++)
    await eat(2000, { date: shiftDate(date, -ago) });
  for (const [ago, pounds] of [
    [21, 183],
    [14, 182],
    [7, 181],
    [0, 180],
  ])
    await saveWeight(getTestDb(), "u1", {
      date: shiftDate(date, -ago),
      pounds,
    });
  expect(await html()).toContain("You burn about 2,500 calories a day");
});

test("after too many searches, foods are no longer looked up", async () => {
  vi.mocked(searchFoods).mockClear().mockResolvedValue({ ok: true, foods: [] });
  for (let i = 0; i < 59; i++) await results("banana");
  const parts = parseMealText("2 eggs and a banana")!;
  const meal = await MealResults({ parts, date, meal: "lunch" });
  const html = renderToStaticMarkup(meal);
  expect(html).toContain("That&#x27;s a lot of searches.");
  expect(await results("banana")).toContain("That&#x27;s a lot of searches.");
  expect(searchFoods).toHaveBeenCalledTimes(59);
});
