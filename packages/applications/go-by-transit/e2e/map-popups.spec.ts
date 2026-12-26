import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { STATES } from "./states";

// Map popups are drawn over the map, so whatever shows through their
// background depends on the tiles under them, which the stubs don't load.
// Check that all of a popup's text is at least 4.5:1 against the popup laid
// over black and over white, in light and dark.

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/**
 * Returns the text in `popup` with the lowest contrast against the popup's
 * background, laid over a black map and over a white one, and that ratio.
 * Leaves out text on a background of its own, such as a button's label.
 */
function lowestContrast(popup: Locator) {
  return popup.evaluate((content) => {
    const rgba = (color: string) => {
      const values = color.match(/[\d.]+/g)!.map(Number);
      const scale = color.startsWith("color(") ? 255 : 1;
      const [r, g, b] = values.slice(0, 3).map((value) => value * scale);
      return { rgb: [r, g, b], a: values[3] ?? 1 };
    };
    const over = (top: string, below: number[]) => {
      const { rgb, a } = rgba(top);
      return rgb.map((channel, index) => channel * a + below[index] * (1 - a));
    };
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((channel) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ownBackground = (element: Element) => {
      for (let node: Element | null = element; node && node !== content;) {
        if (rgba(getComputedStyle(node).backgroundColor).a > 0) return true;
        node = node.parentElement;
      }
      return false;
    };
    const background = getComputedStyle(content).backgroundColor;
    let lowest = { ratio: Infinity, text: "" };
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement!;
      if (!node.textContent!.trim() || !element.checkVisibility()) continue;
      if (ownBackground(element)) continue;
      for (const map of [
        [0, 0, 0],
        [255, 255, 255],
      ]) {
        const back = over(background, map);
        const fore = over(getComputedStyle(element).color, back);
        const [light, dark] = [luminance(back), luminance(fore)].sort(
          (a, b) => b - a,
        );
        const ratio = (light + 0.05) / (dark + 0.05);
        if (ratio < lowest.ratio)
          lowest = { ratio, text: node.textContent!.trim() };
      }
    }
    return lowest;
  });
}

/** Opens a state from `states.ts` with the network stubbed. */
async function openState(page: Page, baseURL: string, name: string) {
  const { route, setup, open } = STATES.find((state) => state.name === name)!;
  await stubNetwork(page, new URL(baseURL).origin);
  await setup?.(page);
  await page.goto(route);
  await page.waitForLoadState("networkidle");
  await open(page);
}

/** Expects all of the text in `popup` to be at least 4.5:1 over any map. */
async function expectReadable(popup: Locator) {
  await expect(popup).toBeVisible();
  const { ratio, text } = await lowestContrast(popup);
  expect(ratio, `"${text}" against the popup`).toBeGreaterThanOrEqual(4.5);
}

test("the vehicle details' text is at least 4.5:1 over any map", async ({
  page,
  baseURL,
}) => {
  await openState(page, baseURL, "Vehicle details");
  await expectReadable(
    page.locator(".transit-vehicle-popup .mapboxgl-popup-content"),
  );
});

test("the Board at popup's text is at least 4.5:1 over any map", async ({
  page,
  baseURL,
}) => {
  await openState(page, baseURL, "Nearby Board at marker popup");
  await expectReadable(page.locator(".mapboxgl-popup-content"));
});

test("a stop popup's text is at least 4.5:1 over any map", async ({
  page,
  baseURL,
}, testInfo) => {
  test.skip(
    testInfo.project.name === "mobile",
    "Stop popups open on hover or focus, and phones show the list first.",
  );
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("nearby/simple-routes");
  await page.waitForLoadState("networkidle");
  await page
    .locator('.transit-simple-route-stop[data-stop-id="8343"]')
    .first()
    .hover();
  await expectReadable(
    page
      .locator(".mapboxgl-popup")
      .filter({ hasText: "8343" })
      .locator(".mapboxgl-popup-content"),
  );
});
