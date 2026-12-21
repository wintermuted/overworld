// Loads every page in both pseudo-locales and fails on text that didn't come
// from the catalog, a wrong <html lang> or dir, and sideways scrolling. Run with
// `npx nx run @overworld/go-by-transit:pseudo-locale`. See docs/internationalization.md.
import { expect, test, type Page } from "@playwright/test";
import {
  expectPseudoLocalized,
  findPseudoLocaleProblems,
} from "../../../../tools/i18n/pseudo-locale-page";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";

const LOCALES = ["en-XA", "en-Arab"] as const;

// Until every area's text is in the catalog, a route skips the full check until
// all of its issues are closed. Remove a route's entry when its last issue
// closes. Every route waits for the shared UI (#1059), which the header uses.
const NOT_CONVERTED: Record<string, number[]> = {
  "./": [1059, 1060],
  "homepage-backup": [1059, 1060],
  stops: [1059, 1061],
  "stop/8334": [1059, 1061],
  lines: [1059, 1062],
  "lines/all": [1059, 1062],
  "lines/max": [1059, 1062],
  "lines/streetcar": [1059, 1062],
  "lines/bus": [1059, 1062],
  "lines/wes": [1059, 1062],
  "lines/100": [1059, 1062],
  planner: [1059, 1063],
  bookmarks: [1059, 1064],
  nearby: [1059, 1065],
  "nearby/places": [1059, 1065],
  "nearby/places/metro:library:albina-library": [1059, 1065],
  "nearby/stops": [1059, 1066],
  "nearby/stops/8334": [1059, 1066],
  "nearby/routes": [1059, 1066],
  "nearby/routes/100": [1059, 1066],
  "nearby/simple-routes": [1059, 1066],
  "nearby/simple-routes/100": [1059, 1066],
  "nearby/planner": [1059, 1067],
  "nearby/directions": [1059, 1067],
  "nearby/directions/arrivals": [1059, 1067],
  "nearby/directions/trip": [1059, 1067],
};

/** Returns the issue links for a route that isn't converted yet, or an empty string. */
function pendingIssues(route: string) {
  return (NOT_CONVERTED[route] ?? [])
    .map((issue) => `https://github.com/wintermuted/overworld/issues/${issue}`)
    .join(" ");
}

/** Waits for the app to render the page and finish loading its data. */
async function ready(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

for (const { name, route } of PAGES) {
  for (const locale of LOCALES) {
    test(`${name} (${route}) sets <html lang> and dir in ${locale}`, async ({
      page,
    }) => {
      await page.goto(`${route}?lng=${locale}`);
      await ready(page);
      const problems = await findPseudoLocaleProblems(page, { locale });
      expect(problems.filter((problem) => problem.startsWith("<html"))).toEqual(
        [],
      );
    });

    test(`${name} (${route}) works in ${locale}`, async ({ page }) => {
      const issues = pendingIssues(route);
      test.skip(Boolean(issues), `Not converted yet: ${issues}`);
      await expectPseudoLocalized(page, route, { locale, ready });
    });
  }
}
