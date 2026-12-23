import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { saveCustomFood } from "./custom-foods";
import { OwnFoods } from "./own-foods";

vi.mock("@/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));

const getTestDb = testDb();
const show = async (query = "") =>
  renderToStaticMarkup(
    await OwnFoods({ query, date: "2026-12-01", meal: "lunch" }),
  );

beforeEach(async () => {
  vi.mocked(getDb).mockResolvedValue(getTestDb());
  await getTestDb()
    .insert(user)
    .values({ id: "u1", name: "Ada", email: "ada@example.com" });
  await saveCustomFood(getTestDb(), "u1", {
    name: "Mom's rice",
    serving: "1 bowl",
    calories: 350,
    protein: 0,
    carbs: 70,
    fat: 0,
  });
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: "u1",
    name: "Ada",
    isGuest: true,
  });
});

test("shows saved foods ready to add, before anything is typed", async () => {
  const html = await show();
  expect(html).toContain("Your foods");
  expect(html).toContain('aria-label="Add Mom&#x27;s rice"');
  expect(html).toContain("350 calories");
  expect(html).toContain("1 bowl");
});

test("a search only shows the ones that match, and fills in the new name", async () => {
  expect(await show("rice")).toContain("Add Mom&#x27;s rice");
  const html = await show("dumplings");
  expect(html).not.toContain("<h2>");
  expect(html).toContain("Add your own food");
  expect(html).toContain('value="dumplings"');
});

test("a visitor without saved foods can add one", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  const html = await show();
  expect(html).not.toContain("<h2>");
  expect(html).toContain("Add your own food");
});
