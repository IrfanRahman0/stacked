import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { user } from "@/db/schema";
import { testDb } from "@/db/test-db";
import { WeightList } from "./weight-list";
import { saveWeight } from "./weights";

vi.mock("@/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));

const getTestDb = testDb();
beforeEach(() => {
  vi.mocked(getDb).mockResolvedValue(getTestDb());
});

test("a new visitor sees that nothing is saved yet", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  expect(renderToStaticMarkup(await WeightList())).toContain("No weights yet.");
});

test("shows the current user's weights", async () => {
  await getTestDb()
    .insert(user)
    .values({ id: "u1", name: "Ada", email: "ada@example.com" });
  await saveWeight(getTestDb(), "u1", { date: "2026-12-21", pounds: 179.5 });
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: "u1",
    name: "Ada",
    isGuest: false,
  });
  const html = renderToStaticMarkup(await WeightList());
  expect(html).toContain("2026-12-21");
  expect(html).toContain("179.5");
});
