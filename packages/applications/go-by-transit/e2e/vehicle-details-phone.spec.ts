import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { isUncovered, openVehicleDetails } from "./vehicleDetails";

test.use({
  geolocation: PORTLAND,
  permissions: ["geolocation"],
  viewport: { width: 360, height: 740 },
});

test.beforeEach(async ({ page, baseURL, isMobile }) => {
  test.skip(!isMobile, "checks the phone layout");
  await stubNetwork(page, new URL(baseURL).origin);
});

test("a phone can see and tap Follow trip in the vehicle details", async ({
  page,
}) => {
  const follow = await openVehicleDetails(page, "en");

  await expect(follow).toBeInViewport({ ratio: 1 });
  await expect.poll(() => isUncovered(follow)).toBe(true);
  const close = page.locator(
    ".transit-vehicle-popup .mapboxgl-popup-close-button",
  );
  await expect(close).toBeVisible();
  await expect.poll(() => isUncovered(close)).toBe(true);

  await follow.tap();
  await expect(
    page.locator(".transit-follow-trip > ol > li").first(),
  ).toBeVisible();
});

test("the vehicle details sheet closes when Tab leaves it", async ({
  page,
}) => {
  await openVehicleDetails(page, "en");
  const popup = page.locator(".transit-vehicle-popup");

  await page.keyboard.press("Tab");
  await expect(popup.locator(".mapboxgl-popup-close-button")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(popup).toHaveCount(0);
});
