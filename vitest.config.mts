import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // Each database test starts a real PostgreSQL, which can be slow on a busy PC.
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "node",
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Lets tests replace Next.js's cookies inside the login library too.
    server: { deps: { inline: ["better-auth"] } },
    env: {
      BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
      BETTER_AUTH_URL: "http://localhost:3000",
    },
  },
});
