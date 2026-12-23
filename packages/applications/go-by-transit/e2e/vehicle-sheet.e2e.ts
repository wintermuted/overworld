// At 320×256, a 1280×1024 screen at 400% zoom, the map's vehicle details open
// as a sheet fixed to the bottom of the screen, and the sheet's content
// scrolls. Check that the control the details focus is in view with its focus
// outline, in English and both pseudo-locales, and that on a wide screen the
// map doesn't move. Run with `npx nx run @overworld/go-by-transit:pseudo-locale`.
import { expect, test, type Locator } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { STATES } from "./states";
import { openVehicleDetails } from "./vehicleDetails";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

/**
 * Returns whether all of the focus outline around `control` is inside the
 * visible part of the vehicle details' scrolling content and the screen.
 */
function outlineShown(control: Locator) {
  return control.evaluate((element) => {
    const style = getComputedStyle(element);
    if (style.outlineStyle === "none") return false;
    const ring =
      parseFloat(style.outlineWidth) +
      Math.max(0, parseFloat(style.outlineOffset));
    const box = element.getBoundingClientRect();
    const sheet = element.closest(".mapboxgl-popup-content")!;
    const top = sheet.getBoundingClientRect().top + sheet.clientTop;
    const bottom = Math.min(top + sheet.clientHeight, innerHeight);
    return box.top - ring >= top - 1 && box.bottom + ring <= bottom + 1;
  });
}

for (const locale of ["en", "en-XA", "en-Arab"]) {
  test.describe(`vehicle details in ${locale}`, () => {
    test.describe("at 320×256", () => {
      test.use({ viewport: { width: 320, height: 256 } });

      test("show the control they focus", async ({ page }) => {
        const follow = await openVehicleDetails(page, locale, "click");
        await expect(page.locator(".transit-vehicle-popup")).toHaveCSS(
          "position",
          "fixed",
        );
        await expect(follow).toBeInViewport({ ratio: 1 });
      });

      test("show its focus outline when opened from the keyboard", async ({
        page,
      }) => {
        await STATES.find(({ name }) => name === "Vehicle details")!.setup!(
          page,
        );
        await page.goto(`nearby/simple-routes?lng=${locale}`);
        await page.waitForLoadState("networkidle");
        await page
          .locator(".transit-vehicle-picker select")
          .selectOption("3901");
        await page.locator(".transit-vehicle-picker button").press("Enter");
        const follow = page.locator(".transit-vehicle-follow");
        await expect(follow).toBeFocused();
        expect(await outlineShown(follow)).toBe(true);
      });
    });

    test.describe("at 1280×800", () => {
      test.use({ viewport: { width: 1280, height: 800 } });

      test("don't move the map when they focus a control", async ({ page }) => {
        await openVehicleDetails(page, locale, "click");
        const popup = page.locator(".transit-vehicle-popup");
        await expect(popup).not.toHaveCSS("position", "fixed");
        expect(
          await page
            .locator(".transit-nearby-map-canvas")
            .evaluate((map) => [map.scrollTop, map.scrollLeft]),
        ).toEqual([0, 0]);
        expect(
          await popup
            .locator(".mapboxgl-popup-content")
            .evaluate((content) => content.scrollTop),
        ).toBe(0);
      });
    });
  });
}
