import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/** Loads the Nearby directions map and returns its Board at marker. */
async function loadBoardAtMarker(page: Page, baseURL: string) {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("nearby/directions?route=100&direction=0&from=8334");
  await page.waitForLoadState("networkidle");
  const marker = page.locator('.mapboxgl-marker[aria-label^="Board at"]');
  await expect(marker).toBeVisible();
  return marker;
}

/** Opens the marker's popup from the keyboard and returns the popup. */
async function openWithKeyboard(page: Page, marker: Locator) {
  await marker.focus();
  await page.keyboard.press("Enter");
  await expect(marker).toHaveAttribute("aria-expanded", "true");
  const popup = page.locator(".mapboxgl-popup").filter({ hasText: "8334" });
  await expect(popup).toBeVisible();
  return popup;
}

test.describe("Nearby directions marker popup", () => {
  test("closing it from the keyboard returns focus to its marker", async ({
    page,
    baseURL,
  }) => {
    const marker = await loadBoardAtMarker(page, baseURL);
    const popup = await openWithKeyboard(page, marker);
    const close = popup.locator(".mapboxgl-popup-close-button");
    await expect(close).toBeFocused();

    await page.keyboard.press("Enter");

    await expect(popup).toBeHidden();
    await expect(marker).toBeFocused();
    await expect(marker).toHaveAttribute("aria-expanded", "false");
  });

  test("closing it with its close button resets the marker's aria-expanded", async ({
    page,
    baseURL,
  }) => {
    const marker = await loadBoardAtMarker(page, baseURL);
    const popup = await openWithKeyboard(page, marker);

    await popup.locator(".mapboxgl-popup-close-button").click();

    await expect(popup).toBeHidden();
    await expect(marker).toHaveAttribute("aria-expanded", "false");
  });
});
