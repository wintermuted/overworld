import { defineConfig, devices } from "@playwright/test";

// An uncommon port (override with PSEUDO_LOCALE_PORT), and no server reuse, so a busy port fails
// instead of testing another app.
const port = Number(process.env.PSEUDO_LOCALE_PORT) || 4318;
// Production builds leave out the pseudo-locales, so the pages are served from an `e2e` mode
// build. It goes under node_modules so it never overwrites the production build in `build/`,
// and is named for the port so runs on different ports don't overwrite each other.
const outDir = `node_modules/.cache/pseudo-locale-${port}`;

// Pseudo-locale page checks for Go By Transit. See docs/internationalization.md.
export default defineConfig({
  testDir: "packages/applications/go-by-transit/e2e",
  // pseudo-locale.e2e.ts checks every page; the other .e2e.ts files check
  // states the page check can't judge, such as units, in the same build.
  testMatch: "*.e2e.ts",
  outputDir: "test-results/pseudo-locale",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI
    ? [
        ["github"],
        ["list"],
        ["html", { open: "never", outputFolder: "playwright-report" }],
      ]
    : [["list"]],
  use: {
    // The trailing slash keeps Vite's base path when a test opens a relative route.
    baseURL: `http://127.0.0.1:${port}/`,
    trace: "retain-on-failure",
    reducedMotion: "reduce",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx vite build --mode e2e --outDir ${outDir} --emptyOutDir && npx vite preview --outDir ${outDir} --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
    timeout: 600_000,
  },
});
