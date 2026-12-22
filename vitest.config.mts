import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // Each database test starts a real PostgreSQL, which can be slow on a busy PC.
  test: { environment: "node", testTimeout: 30_000 },
});
