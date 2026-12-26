// At 400% zoom a 1280×1024 screen is 320×256 CSS pixels. Check every page's
// content still gets the window, not a strip between the header and footer.
import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";
import {
  expectContentGetsWindow,
  NEARBY_WITH_ROUTE,
  SHORT_VIEWPORT,
} from "./shortViewport";

test.use({
  geolocation: PORTLAND,
  permissions: ["geolocation"],
  viewport: SHORT_VIEWPORT,
});

test.beforeEach(async ({ page, baseURL }, testInfo) => {
  test.skip(
    testInfo.project.name === "dark",
    "the layout doesn't change with the colour scheme",
  );
  await stubNetwork(page, new URL(baseURL).origin);
});

for (const { name, route, readyHeading } of [...PAGES, NEARBY_WITH_ROUTE]) {
  test(`${name} (${route}) gives its content the window at 320×256`, async ({
    page,
  }) => {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveTitle(/Go By Transit/);
    await expect(page.locator("main.main-view")).toBeVisible();
    if (readyHeading) {
      await expect(
        page.getByRole("heading", { level: 1, name: readyHeading }),
      ).toBeVisible();
    }
    await expectContentGetsWindow(page);
  });
}
