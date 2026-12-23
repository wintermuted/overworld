import { expect, test, type Locator } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/**
 * Returns the contrast ratios of a time display select's border and outline
 * against the time menu's background, and its outline style and width.
 */
function indicator(select: Locator) {
  return select.evaluate((element) => {
    const luminance = (colour: string) => {
      const [r, g, b] = colour
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map((channel) => {
          const value = Number(channel) / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => {
      const [lighter, darker] = [luminance(a), luminance(b)].sort(
        (x, y) => y - x,
      );
      return (lighter + 0.05) / (darker + 0.05);
    };
    const style = getComputedStyle(element);
    const menu = getComputedStyle(
      element.closest(".transit-time-menu-popover")!,
    ).backgroundColor;
    return {
      border: contrast(style.borderTopColor, menu),
      outline: contrast(style.outlineColor, menu),
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth),
    };
  });
}

test("the time display selects have 3:1 borders and focus outlines", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("");
  await page.waitForLoadState("networkidle");
  const menu = page.locator("details.transit-time-menu");
  await menu.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("open");

  const selects = await menu.locator("select").all();
  expect(selects).toHaveLength(2);
  for (const select of selects) {
    expect((await indicator(select)).border).toBeGreaterThanOrEqual(3);
  }

  for (const select of selects) {
    await page.keyboard.press("Tab");
    await expect(select).toBeFocused();
    const focused = await indicator(select);
    expect(focused.outlineStyle).toBe("solid");
    expect(focused.outlineWidth).toBeGreaterThanOrEqual(2);
    expect(focused.outline).toBeGreaterThanOrEqual(3);
  }
});
