import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createDb, getDb } from "@/db/client";
import { GET } from "./route";

vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));
// connection() only works while Next.js is handling a real request.
vi.mock("next/server", () => ({ connection: async () => {} }));

const logged = vi.spyOn(console, "error");
beforeEach(() => logged.mockImplementation(() => {}));
afterEach(() => logged.mockReset());

test("reports ok when the database answers", async () => {
  vi.mocked(getDb).mockResolvedValue(await createDb());
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});

test("reports an error without details when the database is down", async () => {
  const error = new Error("secret path");
  vi.mocked(getDb).mockRejectedValue(error);
  const res = await GET();
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ status: "error" });
  expect(logged).toHaveBeenCalledWith("Health check failed", error);
});
