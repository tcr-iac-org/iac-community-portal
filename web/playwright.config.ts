import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Runs against the production standalone server; run `npm run build` first.
  webServer: {
    command: "npm run bundle:standalone && npm run start",
    env: { PORT: String(PORT), HOSTNAME: "localhost" },
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
