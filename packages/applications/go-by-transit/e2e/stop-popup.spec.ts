import { expect, test, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/** Longer than the popup's hide delay, so a popup that's going to close has. */
const SETTLE_MS = 700;

/** Loads the Nearby route list and returns the first stop link for stop 8343. */
async function loadStopLink(page: Page, baseURL: string) {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("nearby/simple-routes");
  await page.waitForLoadState("networkidle");
  const link = page.locator('.transit-simple-route-stop[data-stop-id="8343"]');
  await expect(link.first()).toBeVisible();
  return link.first();
}

/** The map popup for stop 8343. */
function stopPopup(page: Page) {
  return page.locator(".mapboxgl-popup").filter({ hasText: "8343" });
}

/** Moves the pointer onto the middle of the popup's content. */
async function moveOntoPopup(page: Page) {
  const box = await stopPopup(page)
    .locator(".mapboxgl-popup-content")
    .boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

/** The point on the page where the popup's tip points, which is its stop. */
async function stopPoint(page: Page) {
  const popup = stopPopup(page);
  await expect(popup).toHaveClass(/mapboxgl-popup-anchor-bottom/);
  const tip = popup.locator(".mapboxgl-popup-tip");
  // Waits for the map's camera to settle, so the stop doesn't move later.
  let box = await tip.boundingBox();
  for (let tries = 0; tries < 20; tries++) {
    await page.waitForTimeout(250);
    const next = await tip.boundingBox();
    if (next && box && next.x === box.x && next.y === box.y) break;
    box = next;
  }
  expect(box).not.toBeNull();
  return { x: box.x + box.width / 2, y: box.y + box.height };
}

test.describe("Nearby stop popup", () => {
  test.skip(({ isMobile }) => isMobile, "hover needs a pointer");

  test("stays while the pointer moves from a list stop onto it, and Escape hides it", async ({
    page,
    baseURL,
  }) => {
    const link = await loadStopLink(page, baseURL);

    await link.hover();
    await expect(stopPopup(page)).toBeVisible();

    await moveOntoPopup(page);
    await page.waitForTimeout(SETTLE_MS);
    await expect(stopPopup(page)).toBeVisible();

    const focused = await page.evaluateHandle(() => document.activeElement);
    await page.keyboard.press("Escape");
    await expect(stopPopup(page)).toBeHidden();
    expect(
      await page.evaluate(
        (element) => document.activeElement === element,
        focused,
      ),
    ).toBe(true);

    // It stays hidden until the next hover.
    await page.mouse.move(1, 1);
    await page.waitForTimeout(SETTLE_MS);
    await expect(stopPopup(page)).toBeHidden();
    await link.hover();
    await expect(stopPopup(page)).toBeVisible();
  });

  test("stays while the pointer moves from a map stop onto it", async ({
    page,
    baseURL,
  }) => {
    const link = await loadStopLink(page, baseURL);
    await link.hover();
    await expect(stopPopup(page)).toBeVisible();
    const stop = await stopPoint(page);
    await page.mouse.move(1, 1);
    await expect(stopPopup(page)).toBeHidden();

    // Just below the stop's center, clear of the popup's tip.
    await page.mouse.move(stop.x, stop.y + 4);
    await expect(stopPopup(page)).toBeVisible();

    await moveOntoPopup(page);
    await page.waitForTimeout(SETTLE_MS);
    await expect(stopPopup(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(stopPopup(page)).toBeHidden();
  });

  test("Escape hides a popup opened by keyboard focus without moving focus", async ({
    page,
    baseURL,
  }) => {
    const link = await loadStopLink(page, baseURL);

    await link.focus();
    await expect(stopPopup(page)).toBeVisible();
    await page.keyboard.press("Escape");

    await expect(stopPopup(page)).toBeHidden();
    await expect(link).toBeFocused();
  });
});
