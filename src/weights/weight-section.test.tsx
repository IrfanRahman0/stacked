import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { saveGoals } from "@/goals/goals";
import { WeightSection } from "./weight-section";
import { saveWeight } from "./weights";

vi.mock("@/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));

const getTestDb = testDb();
const date = "2026-12-22";
const show = async () => renderToStaticMarkup(await WeightSection({ date }));
beforeEach(() => {
  vi.mocked(getDb).mockResolvedValue(getTestDb());
});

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
const weigh = (day: string, pounds: number) =>
  saveWeight(getTestDb(), "u1", { date: day, pounds });

test("a new visitor sees what is needed", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  expect(await show()).toContain("No weights yet.");
});

test("one weight is a point, two or more a line", async () => {
  await logIn();
  await weigh("2026-12-21", 179.5);
  const one = await show();
  expect(one).toContain("179.5 lb");
  expect(one).toContain("<circle");
  expect(one).not.toContain("<polyline");
  await weigh("2026-12-22", 179);
  expect(await show()).toContain("<polyline");
});

test("the numbers can be read without seeing the chart", async () => {
  await logIn();
  await weigh("2026-12-01", 181);
  await weigh("2026-12-21", 179.5);
  const html = await show();
  for (const words of ["December 1", "181 lb", "December 21", "179.5 lb"])
    expect(html).toContain(words);
});

test("weights are placed by date, so gaps look like gaps", async () => {
  await logIn();
  await weigh("2026-12-01", 180);
  await weigh("2026-12-02", 180);
  await weigh("2026-12-11", 180);
  const points = (await show()).match(/points="([^"]+)"/)![1].split(" ");
  expect(points.map((point) => parseFloat(point))).toEqual([0, 80, 800]);
});

test("shows how far the goal weight is", async () => {
  await logIn();
  await weigh("2026-12-21", 179.5);
  await saveGoals(getTestDb(), "u1", date, {
    calories: 2000,
    waterMl: 2000,
    pounds: 172,
  });
  expect(await show()).toContain("7.5 lb from your goal of 172 lb");
});
