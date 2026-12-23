import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

const site = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  workers: 3, // more would make the animation tests wait for the processor
  // Uses the Chrome already on this PC and on GitHub's machines.
  use: { baseURL: site, channel: "chrome", trace: "retain-on-failure" },
  webServer: [
    { command: "node e2e/fake-usda.mjs", port: 3101 },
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
      },
    },
  ],
});
