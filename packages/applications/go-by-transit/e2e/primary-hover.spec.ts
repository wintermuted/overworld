import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { STATES } from "./states";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/**
 * Returns the lowest contrast between a button's label text and its
 * background, blended over what's behind it if it's translucent. Waits for
 * the button's transitions to finish first, so a hovered button is measured
 * in its hover colours.
 */
function labelContrast(button: Locator) {
  return button.evaluate(async (element) => {
    await Promise.all(
      element
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished.catch(() => undefined)),
    );
    // Any CSS colour, such as the color(srgb …) a color-mix() computes to,
    // drawn to one pixel and read back as sRGB and alpha.
    const context = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true })!;
    const paint = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const layers: number[][] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      const colour = paint(getComputedStyle(node).backgroundColor);
      if (colour[3] > 0) layers.unshift(colour);
      if (colour[3] >= 1) break;
    }
    const page = getComputedStyle(document.documentElement).getPropertyValue(
      "--wm-color-bg",
    );
    const background = layers.reduce(
      (below, [r, g, b, a]) =>
        [r, g, b].map((channel, i) => channel * a + below[i] * (1 - a)),
      paint(page).slice(0, 3),
    );
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((channel) => {
        const v = channel / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const ratios: number[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent!.trim()) continue;
      const text = paint(getComputedStyle(node.parentElement!).color);
      const [lighter, darker] = [
        luminance(text.slice(0, 3)),
        luminance(background),
      ].sort((x, y) => y - x);
      ratios.push((lighter + 0.05) / (darker + 0.05));
    }
    return Math.min(...ratios);
  });
}

/**
 * Checks that a primary button's label is at least 4.5:1 against its
 * background at rest and while the pointer is over it.
 */
async function expectReadableOnHover(page: Page, button: Locator) {
  await expect(button).toHaveClass(/\bwm-btn-primary\b/);
  await page.mouse.move(0, 0);
  expect(await labelContrast(button), "at rest").toBeGreaterThanOrEqual(4.5);
  await button.hover();
  expect(await labelContrast(button), "while hovered").toBeGreaterThanOrEqual(
    4.5,
  );
  await page.mouse.move(0, 0);
}

test("the Vehicles toggle's label stays readable while hovered", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL!).origin);
  await page.goto("nearby/simple-routes");
  await page.waitForLoadState("networkidle");
  const toggle = page.locator(".transit-map-vehicles-toggle");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expectReadableOnHover(page, toggle);
});

test("the North-up button's label stays readable while hovered", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL!).origin);
  const state = STATES.find(({ name }) => name === "Followed vehicle trip")!;
  await state.setup!(page);
  await page.goto(state.route);
  await page.waitForLoadState("networkidle");
  await state.open(page);
  const northUp = page
    .locator(".transit-follow-view-controls")
    .getByRole("button", { name: "North-up" });
  await expect(northUp).toHaveAttribute("aria-pressed", "true");
  await expectReadableOnHover(page, northUp);
});
