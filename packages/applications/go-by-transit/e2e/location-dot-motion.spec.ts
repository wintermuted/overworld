import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

// The stop page's map marks the stop with a red dot that pulses. Check that it
// stays still with reduced motion, and stops moving within the 5 seconds WCAG
// 2.2.2 allows without it.

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }, testInfo) => {
  test.skip(
    testInfo.project.name !== "light",
    "The dot moves the same way in every theme and on every screen.",
  );
  await stubNetwork(page, new URL(baseURL).origin);
});

/**
 * Returns how many of the dot's red pixels a screenshot of the map shows.
 * Decodes the screenshot in the page, so it needs no image library.
 */
async function dotPixels(page: Page, screenshot: Buffer) {
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    let count = 0;
    for (let index = 0; index < data.length; index += 4) {
      const [red, green, blue] = data.slice(index, index + 3);
      if (red > 220 && green < 140 && blue < 140) count += 1;
    }
    return count;
  }, screenshot.toString("base64"));
}

/** Opens the stop page and waits until its map shows the dot. */
async function openStopMap(page: Page) {
  await page.goto("stop/8334");
  const map = page.locator(".mapboxgl-canvas");
  await map.scrollIntoViewIfNeeded();
  await expect
    .poll(async () => dotPixels(page, await map.screenshot()), {
      message: "the map shows the dot",
    })
    .toBeGreaterThan(0);
  return map;
}

/** Returns whether two screenshots of `map`, half a second apart, match. */
async function isStill(map: Locator) {
  const before = await map.screenshot();
  await map.page().waitForTimeout(500);
  return before.equals(await map.screenshot());
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the stop page's dot doesn't move", async ({ page }) => {
    const map = await openStopMap(page);
    expect(await isStill(map)).toBe(true);
  });
});

test("the stop page's dot stops moving within 5 seconds", async ({ page }) => {
  const map = await openStopMap(page);
  await page.waitForTimeout(4_000);
  expect(await isStill(map)).toBe(true);
});
