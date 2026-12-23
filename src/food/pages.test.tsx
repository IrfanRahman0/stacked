import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { DayLog } from "./day-log";
import { addEntry, type NewEntry } from "./entries";
import { SearchResults } from "./search-results";
import { searchFoods } from "./usda";

vi.mock("@/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("./usda", () => ({ searchFoods: vi.fn() }));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));

const getTestDb = testDb();
const date = "2026-12-01";
const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const day = async () => renderToStaticMarkup(await DayLog({ date }));
const results = async (query: string) =>
  renderToStaticMarkup(await SearchResults({ query, date, meal: "lunch" }));

beforeEach(() => {
  vi.mocked(getDb).mockResolvedValue(getTestDb());
  vi.mocked(getCurrentUser).mockResolvedValue(null);
});

test("an empty day says so and offers to add to every meal", async () => {
  const html = await day();
  expect(html).toContain("Nothing logged yet.");
  expect(html).toContain('href="/?date=2026-11-30"');
  expect(html).toContain('href="/?date=2026-12-02"');
  for (const meal of ["breakfast", "lunch", "dinner", "snacks"])
    expect(html).toContain(`href="/add?date=${date}&amp;meal=${meal}"`);
});

test("the day shows its foods and totals", async () => {
  await getTestDb()
    .insert(user)
    .values({ id: "u1", name: "Ada", email: "ada@example.com" });
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: "u1",
    name: "Ada",
    isGuest: false,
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
  await addEntry(getTestDb(), "u1", banana);
  await addEntry(getTestDb(), "u1", { ...banana, meal: "dinner", quantity: 1 });

  const html = await day();
  expect(text(html)).toContain(
    "367 calories 2.8 g protein 85.8 g carbs 1.1 g fat",
  );
  expect(text(html)).toContain("244 calories");
  expect(html).toContain('aria-label="Delete Banana, raw from dinner"');
  expect(html).not.toContain("Nothing logged yet.");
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
