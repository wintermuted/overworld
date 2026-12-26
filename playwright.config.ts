import { defineConfig, devices } from "@playwright/test";

// An uncommon port (override with A11Y_PORT), and no server reuse, so a busy port fails instead of testing another app.
const port = Number(process.env.A11Y_PORT) || 4317;

// Page-level accessibility checks for Go By Transit. See docs/accessibility.md.
export default defineConfig({
  testDir: "packages/applications/go-by-transit/e2e",
  outputDir: "test-results/playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // CI's WCAG checks badge reads the JSON report: see docs/accessibility.md.
  reporter: process.env.CI
    ? [
        ["github"],
        ["list"],
        ["html", { open: "never", outputFolder: "playwright-report" }],
        ["json", { outputFile: "a11y-report.json" }],
      ]
    : [["list"]],
  use: {
    // The trailing slash keeps Vite's base path for the relative routes in e2e/routes.ts.
    baseURL: `http://127.0.0.1:${port}/`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "light",
      use: { ...devices["Desktop Chrome"], colorScheme: "light" },
    },
    {
      name: "dark",
      use: { ...devices["Desktop Chrome"], colorScheme: "dark" },
    },
    { name: "mobile", use: { ...devices["Pixel 7"], colorScheme: "light" } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 600_000,
  },
});
