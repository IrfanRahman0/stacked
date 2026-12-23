import { afterEach, expect, test, vi } from "vitest";
import config from "../next.config";

afterEach(() => vi.unstubAllEnvs());

test("online, every other address leads to the main one", async () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("BETTER_AUTH_URL", "https://stacked.example:444");
  expect(await config.redirects!()).toEqual([
    {
      source: "/:path*",
      missing: [{ type: "host", value: "stacked.example" }],
      destination: "https://stacked.example:444/:path*",
      permanent: false,
    },
  ]);
});

test("on this computer nothing is sent elsewhere", async () => {
  vi.stubEnv("VERCEL_ENV", undefined);
  expect(await config.redirects!()).toEqual([]);
});
