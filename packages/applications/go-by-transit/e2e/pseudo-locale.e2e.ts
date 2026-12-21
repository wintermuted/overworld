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

// @wintermuted/ui-react 1.2.0's Dialog always labels its close button "Close"
// and "Close dialog" in English, with no prop to change them:
// https://github.com/wintermuted/wintermuted-ui/issues/166. The text isn't
// from the catalog, so the pseudo-locales leave it unchanged. Longest first.
const ALLOW = ["Close dialog", "Close"];

// Until every area's text is in the catalog, a route skips the full check until
// the issues of every area it shows are closed. Each area's pull request removes
// its issue from the routes.
const NOT_CONVERTED: Record<string, number[]> = {
  stops: [1061],
  "stop/8334": [1061],
  lines: [1062],
  "lines/all": [1062],
  "lines/max": [1062],
  "lines/streetcar": [1062],
  "lines/bus": [1062],
  "lines/wes": [1062],
  "lines/100": [1062, 1066, 1064],
  planner: [1063],
  bookmarks: [1064],
  nearby: [1065],
  "nearby/places": [1065],
  "nearby/places/metro:library:albina-library": [1065],
  "nearby/stops": [1066, 1065],
  "nearby/stops/8334": [1066, 1065],
  "nearby/routes": [1066, 1065],
  "nearby/routes/100": [1066, 1065],
  "nearby/simple-routes": [1066, 1065],
  "nearby/simple-routes/100": [1066, 1065],
  "nearby/planner": [1067, 1065, 1063],
  "nearby/directions": [1067, 1065],
  "nearby/directions/arrivals": [1067, 1065],
  "nearby/directions/trip": [1067, 1065],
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
      await expectPseudoLocalized(page, route, { locale, ready, allow: ALLOW });
    });
  }
}
