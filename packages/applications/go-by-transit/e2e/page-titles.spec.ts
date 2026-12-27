// WCAG 2.4.2 Page Titled: each page's title names the page, then the app, and
// changes as the app moves between pages without reloading. Each value in a
// title, such as a stop's name and ID, sits between the isolates U+2068 and
// U+2069, so it keeps its order in a right-to-left language.
import { expect, test, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";

/** The title of each page in routes.ts once its data loads, by route. */
const TITLES: Record<string, string> = {
  "./": "Home | Go By Transit",
  stops: "Stops | Go By Transit",
  planner: "Plan a trip | Go By Transit",
  nearby: "Nearby | Go By Transit",
  "nearby/planner": "Plan a trip nearby | Go By Transit",
  "nearby/places": "Places nearby | Go By Transit",
  "nearby/places/metro:library:albina-library":
    "\u2068Albina Library\u2069 | Go By Transit",
  "nearby/simple-routes": "Routes nearby | Go By Transit",
  "nearby/simple-routes/100": "Route \u2068100\u2069 | Go By Transit",
  "nearby/directions": "Directions | Go By Transit",
  "nearby/directions/arrivals": "Trip times | Go By Transit",
  "nearby/directions/trip": "Trip details | Go By Transit",
  "nearby/stops": "Stops nearby | Go By Transit",
  "nearby/stops/8334":
    "\u2068Pioneer Square South MAX Station\u2069 (\u20688334\u2069) | Go By Transit",
  "nearby/routes": "Routes nearby | Go By Transit",
  "nearby/routes/100": "Route \u2068100\u2069 | Go By Transit",
  "homepage-backup": "Previous home page | Go By Transit",
  "stop/8334":
    "\u2068Pioneer Square South MAX Station\u2069 (\u20688334\u2069) | Go By Transit",
  lines: "Lines | Go By Transit",
  "lines/all": "All lines | Go By Transit",
  "lines/max": "\u2068MAX\u2069 Light Rail | Go By Transit",
  "lines/streetcar": "Streetcar lines | Go By Transit",
  "lines/bus": "Bus lines | Go By Transit",
  "lines/wes": "\u2068WES\u2069 Commuter Rail | Go By Transit",
  "lines/100": "\u2068MAX Blue Line\u2069 | Go By Transit",
  bookmarks: "Bookmarks | Go By Transit",
};

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }, testInfo) => {
  test.skip(
    testInfo.project.name !== "light",
    "titles don't change with the theme or screen size",
  );
  await stubNetwork(page, new URL(baseURL).origin);
});

/** Waits for the app to render its main region. */
async function ready(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
}

for (const { name, route } of PAGES) {
  test(`${name} (${route}) is titled for its page`, async ({ page }) => {
    expect(TITLES[route], `add ${route}'s title to TITLES`).toBeDefined();
    await page.goto(route);
    await ready(page);
    await expect(page).toHaveTitle(TITLES[route]);
  });
}

test("an unknown page is titled Page not found", async ({ page }) => {
  await page.goto("no-such-page");
  await ready(page);
  await expect(page).toHaveTitle("Page not found | Go By Transit");
});

test("the title follows navigation within the app", async ({ page }) => {
  await page.goto("lines");
  await ready(page);
  await expect(page).toHaveTitle(TITLES.lines);

  await page.locator('main a[href$="/lines/max"]').first().click();
  await expect(page).toHaveTitle(TITLES["lines/max"]);

  await page.locator('main a[href$="/lines/100"]').first().click();
  await expect(page).toHaveTitle(TITLES["lines/100"]);

  await page.goBack();
  await expect(page).toHaveTitle(TITLES["lines/max"]);

  await page
    .getByRole("navigation", { name: "Primary navigation" })
    .getByRole("link", { name: "Plan a trip" })
    .click();
  await expect(page).toHaveTitle(TITLES.planner);
});
