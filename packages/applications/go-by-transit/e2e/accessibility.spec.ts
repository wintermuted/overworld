import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

// WCAG 2.2 Level AA, the wintermuted accessibility standard's target.
const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Every route in RootAppRoutes. The app has no sign-in, so all of them are public. A page that
// renders different content once its data loads names the heading to wait for before scanning.
const PAGES: [name: string, path: string, readyHeading?: string][] = [
  ["Home", "/"],
  ["Stop catalog", "/stops"],
  ["Trip planner", "/planner"],
  ["Nearby", "/nearby"],
  ["Nearby trip planner", "/nearby/planner"],
  ["Nearby places", "/nearby/places"],
  // Served from the app's own place data, so the details panel loads without stubs.
  [
    "Nearby place",
    "/nearby/places/metro:library:albina-library",
    "Albina Library",
  ],
  ["Nearby simple routes", "/nearby/simple-routes"],
  ["Nearby simple route arrivals", "/nearby/simple-routes/100"],
  ["Nearby directions", "/nearby/directions"],
  ["Nearby direction arrivals", "/nearby/directions/arrivals"],
  ["Nearby direction trip", "/nearby/directions/trip"],
  ["Nearby stops", "/nearby/stops"],
  ["Nearby stop", "/nearby/stops/8334"],
  ["Nearby routes", "/nearby/routes"],
  ["Nearby route", "/nearby/routes/100"],
  ["Previous home page", "/homepage-backup"],
  ["Stop", "/stop/8334"],
  ["Lines", "/lines"],
  ["All lines", "/lines/all"],
  ["MAX lines", "/lines/max"],
  ["Streetcar lines", "/lines/streetcar"],
  ["Bus lines", "/lines/bus"],
  ["WES line", "/lines/wes"],
  ["Line", "/lines/100"],
  ["Bookmarks", "/bookmarks"],
];

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

for (const [name, path, readyHeading] of PAGES) {
  test(`${name} (${path}) has no WCAG 2.2 AA axe violations`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await stubNetwork(page, new URL(baseURL).origin);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    // Guards against checking some other app that answered on the port.
    await expect(page).toHaveTitle(/Go By Transit/);
    await expect(page.locator("main.main-view")).toBeVisible();
    if (readyHeading) {
      await expect(
        page.getByRole("heading", { name: readyHeading }),
      ).toBeVisible();
    }
    // Measure the settled page, not a control part-way through a fade.
    await page.evaluate(() =>
      Promise.all(
        document.getAnimations().map((animation) => animation.finished),
      ),
    );

    const { violations, incomplete } = await new AxeBuilder({ page })
      .withTags(WCAG_22_AA)
      .analyze();

    // axe can't decide some checks, such as contrast over images or gradients.
    // They don't fail the test, but are recorded so they can be reviewed.
    for (const { id, nodes } of incomplete) {
      testInfo.annotations.push({
        type: "axe-incomplete",
        description: `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
      });
    }

    const found = violations.map(({ id, impact, help, helpUrl, nodes }) =>
      [
        `${id} (${impact}): ${help} ${helpUrl}`,
        ...nodes.map((node) => `  ${node.target.join(" ")}\n    ${node.html}`),
      ].join("\n"),
    );
    expect(found, found.join("\n")).toEqual([]);
  });
}
