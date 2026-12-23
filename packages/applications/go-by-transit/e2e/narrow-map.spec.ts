// Below 768 px wide, Nearby stacks its list above the map. Check the map gets
// a usable height on phones and at 200% zoom on a laptop, with Vehicles on,
// and that the map controls and vehicle status below it can be scrolled to.
import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { NEARBY_WITH_ROUTE } from "./shortViewport";

const WINDOWS = [
  { name: "a 360×740 phone", width: 360, height: 740, phone: true },
  { name: "a 390×844 phone", width: 390, height: 844, phone: true },
  {
    name: "640×512, a 1280×1024 screen at 200% zoom",
    width: 640,
    height: 512,
    phone: false,
  },
];

const VIEWS = [
  { name: "Nearby routes", route: "nearby/simple-routes" },
  { name: "Nearby stops", route: "nearby/stops" },
  NEARBY_WITH_ROUTE,
];

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }, testInfo) => {
  test.skip(
    testInfo.project.name !== "light",
    "each test sets its own window, and the layout doesn't change with the colour scheme",
  );
  await stubNetwork(page, new URL(baseURL).origin);
});

for (const { name, width, height, phone } of WINDOWS) {
  test.describe(`on ${name}`, () => {
    test.use({
      viewport: { width, height },
      isMobile: phone,
      hasTouch: phone,
    });

    for (const view of VIEWS) {
      test(`${view.name} shows the map, with its controls below it`, async ({
        page,
      }) => {
        await page.goto(view.route);
        await page.waitForLoadState("networkidle");
        await expect(page.locator(".transit-vehicle-status")).toBeVisible();

        const map = await page
          .locator(".transit-nearby-map-canvas")
          .boundingBox();
        expect(map.height, "the map's height").toBeGreaterThanOrEqual(
          height * 0.4,
        );

        const parts = await page.evaluate(() =>
          [
            ".transit-nearby-sidebar",
            ".transit-nearby-map-stage",
            ".transit-nearby-map-controls",
            ".transit-vehicle-status",
          ].map((selector) => {
            const { top, bottom } = document
              .querySelector(selector)!
              .getBoundingClientRect();
            return { selector, top, bottom };
          }),
        );
        for (let i = 1; i < parts.length; i++) {
          const [above, below] = [parts[i - 1], parts[i]];
          expect(
            above.bottom,
            `${above.selector} overlaps ${below.selector}`,
          ).toBeLessThanOrEqual(below.top + 1);
        }

        for (const selector of [
          ".transit-nearby-map-controls",
          ".transit-vehicle-status",
        ]) {
          const part = page.locator(selector);
          await part.scrollIntoViewIfNeeded();
          await expect(part).toBeInViewport({ ratio: 0.95 });
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
          "the page scrolls sideways",
        ).toBeLessThanOrEqual(0);
      });
    }
  });
}
