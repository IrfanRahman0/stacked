import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const site = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  workers: 3, // more would make the animation tests wait for the processor
  // Uses the Chrome already on this PC and on GitHub's machines.
  // A phone, because that is where the site is used most. Tests that also need
  // a computer set their own width.
  use: {
    ...devices["Pixel 7"],
    baseURL: site,
    // Each worker is another visitor, or together they'd reach the limits.
    extraHTTPHeaders: {
      "x-forwarded-for": `10.0.0.${process.env.TEST_WORKER_INDEX ?? 0}`,
    },
    // Someone who was already asked for goals; goals-first.spec.ts tests that.
    storageState: {
      cookies: [],
      origins: [
        { origin: site, localStorage: [{ name: "goals-asked", value: "yes" }] },
      ],
    },
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: [
    { command: "node e2e/fake-usda.mjs", port: 3101 },
    { command: "node e2e/fake-email.mjs", port: 3102 },
    {
      command: "npx next start -H 127.0.0.1 -p 3100",
      url: `${site}/api/health`,
      // Its own empty database, so it never touches real data or the real key.
      env: {
        PGLITE_DIR: join(tmpdir(), `calorie-tracker-test-${Date.now()}`),
        BETTER_AUTH_URL: site,
        BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
        USDA_API_URL: "http://127.0.0.1:3101",
        USDA_API_KEY: "not-a-real-key",
        GMAIL_ADDRESS: "stacked@example.com",
        EMAIL_SERVER: "smtp://127.0.0.1:3103",
        GOOGLE_CLIENT_ID: "not-a-real-id",
        GOOGLE_CLIENT_SECRET: "not-a-real-secret",
      },
    },
  ],
});
