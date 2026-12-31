import { defineConfig, devices } from "@playwright/test";

// Not Vite's default port, so a dev server you have open is left alone.
const url = "http://localhost:5199";

export default defineConfig({
  testDir: "e2e",
  // Not *.test.ts or *.spec.ts, which Vitest would pick up too.
  testMatch: "*.e2e.ts",
  use: { ...devices["Desktop Chrome"], baseURL: url },
  webServer: { command: "pnpm start --port 5199 --strictPort", url },
});
