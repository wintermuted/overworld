import { expect, test, type Locator } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { STATES } from "./states";

// Mapbox draws the attribution over the map, so what shows through its box
// depends on the tiles under it, which the stubs don't load. Check its text,
// and its links before and while hovered, against the box laid over black and
// over white tiles, in light and dark.

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

const layers = STATES.find(({ name }) => name === "Nearby map layer lists")!;

test.beforeEach(async ({ page, baseURL }, testInfo) => {
  test.skip(
    testInfo.project.name === "mobile",
    "Phones show the attribution as a button until it's opened.",
  );
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto(layers.route);
  await page.waitForLoadState("networkidle");
  await layers.open(page);
});

/**
 * Returns the lowest contrast ratio between `text`'s colour and the
 * attribution box around it, with the box laid over a black map and over a
 * white one.
 */
function lowestContrast(text: Locator) {
  return text.evaluate((element) => {
    const rgba = (color: string) => {
      const [r, g, b, a = 1] = color.match(/[\d.]+/g)!.map(Number);
      return { rgb: [r, g, b], a };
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
    const box = element.closest(".mapboxgl-ctrl-attrib")!;
    const ratios = [
      [0, 0, 0],
      [255, 255, 255],
    ].map((map) => {
      const background = over(getComputedStyle(box).backgroundColor, map);
      const foreground = over(getComputedStyle(element).color, background);
      const [light, dark] = [luminance(background), luminance(foreground)].sort(
        (a, b) => b - a,
      );
      return (light + 0.05) / (dark + 0.05);
    });
    return Math.min(...ratios);
  });
}

test("the map attribution's text and links are at least 4.5:1 over any map", async ({
  page,
}) => {
  const inner = page.locator(".mapboxgl-ctrl-attrib-inner");
  await expect(inner).toContainText("City of Portland");
  // The sources are plain text, outside the attribution's links.
  expect(
    await inner.evaluate((element) =>
      [...element.childNodes].some(
        (node) =>
          node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== "",
      ),
    ),
  ).toBe(true);
  expect(await lowestContrast(inner)).toBeGreaterThanOrEqual(4.5);

  const links = inner.locator("a");
  await expect(links.first()).toBeVisible();
  for (const link of await links.all()) {
    await expect(link).toHaveCSS("text-decoration-line", "underline");
    expect(await lowestContrast(link)).toBeGreaterThanOrEqual(4.5);
    await link.hover();
    expect(await lowestContrast(link)).toBeGreaterThanOrEqual(4.5);
  }
});
