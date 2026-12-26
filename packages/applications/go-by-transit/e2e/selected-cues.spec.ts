import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/** The tab bars outside ui-theme's Tabs, and a page each one shows on. */
const TAB_BARS = [
  { name: "Lines", route: "lines/all", bar: ".transit-service-nav" },
  { name: "Nearby", route: "nearby/simple-routes", bar: ".nearby-routes-nav" },
  { name: "stop page's", route: "stop/8334", bar: ".transit-service-nav" },
];

/**
 * Returns how an element draws its selected and focused states: its inset
 * bottom bar's thickness and its contrast against the element's background,
 * its `::before` mark's contrast against that background, or 0 without one,
 * and its outline's style, width, contrast against the background and how far
 * it reaches past each edge of the box that `clip` clips it to, where a
 * positive number is cut off. Waits for the element's transitions first.
 */
async function look(element: Locator, clip?: Locator) {
  return element.evaluate(
    async (target, container) => {
      await Promise.all(
        target
          .getAnimations()
          .map((animation) => animation.finished.catch(() => undefined)),
      );
      const context = document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true })!;
      // Any CSS colour drawn to one pixel and read back as sRGB.
      const luminance = (value: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data]
          .slice(0, 3)
          .map((channel) => {
            const v = channel / 255;
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a: string, b: string) => {
        const [lighter, darker] = [luminance(a), luminance(b)].sort(
          (x, y) => y - x,
        );
        return (lighter + 0.05) / (darker + 0.05);
      };
      const style = getComputedStyle(target);
      const background = style.backgroundColor;
      const shadow = style.boxShadow.match(
        /^(.+\)) 0px (-?[\d.]+)px 0px 0px inset$/,
      );
      const bar = shadow && Number(shadow[2]) < 0 ? -Number(shadow[2]) : 0;
      const mark = getComputedStyle(target, "::before");
      const width = parseFloat(style.outlineWidth);
      const reach = width + parseFloat(style.outlineOffset);
      const box = target.getBoundingClientRect();
      let clipped = 0;
      if (container) {
        // Overflow is clipped to the padding box, inside the border.
        const outer = container.getBoundingClientRect();
        const top = outer.top + container.clientTop;
        const left = outer.left + container.clientLeft;
        clipped = Math.max(
          top - (box.top - reach),
          left - (box.left - reach),
          box.bottom + reach - (top + container.clientHeight),
          box.right + reach - (left + container.clientWidth),
        );
      }
      return {
        focusVisible: target.matches(":focus-visible"),
        bar,
        barContrast: shadow && bar ? contrast(shadow[1], background) : 0,
        markContrast:
          mark.content === "none" || mark.maskImage === "none"
            ? 0
            : contrast(mark.backgroundColor, background),
        outline: style.outlineStyle,
        outlineWidth: width,
        outlineContrast: contrast(style.outlineColor, background),
        clipped,
      };
    },
    await clip?.elementHandle(),
  );
}

/** Loads a page and returns its tab bar once its tabs show. */
async function openTabs(
  page: Page,
  origin: string,
  route: string,
  bar: string,
) {
  await stubNetwork(page, origin);
  await page.goto(route);
  const tabs = page.locator(bar).first();
  await expect(tabs.locator(".wm-tab-btn").nth(1)).toBeVisible();
  await page.mouse.move(0, 0);
  return tabs;
}

for (const { name, route, bar } of TAB_BARS) {
  test(`the ${name} tabs show which is selected without colour`, async ({
    page,
    baseURL,
  }) => {
    const tabs = await openTabs(page, new URL(baseURL).origin, route, bar);
    const selected = tabs.locator('.wm-tab-btn[aria-current="page"]');
    const others = tabs.locator(".wm-tab-btn:not([aria-current])");
    await expect(selected).toHaveCount(1);

    const atRest = await look(selected);
    expect(atRest.bar, "a bar along the selected tab").toBeGreaterThanOrEqual(
      2,
    );
    expect(atRest.barContrast).toBeGreaterThanOrEqual(3);
    for (const other of await others.all())
      expect((await look(other)).bar, "no bar on other tabs").toBe(0);

    await selected.hover();
    expect(
      (await look(selected)).barContrast,
      "while hovered",
    ).toBeGreaterThanOrEqual(3);
  });

  test(`the ${name} tabs show a whole focus outline`, async ({
    page,
    baseURL,
  }) => {
    const tabs = await openTabs(page, new URL(baseURL).origin, route, bar);
    const selected = tabs.locator('.wm-tab-btn[aria-current="page"]');
    const resting = await look(selected);
    for (const tab of await tabs.locator(".wm-tab-btn").all()) {
      await tab.focus();
      const focused = await look(tab, tabs);
      expect(focused.focusVisible).toBe(true);
      expect(focused.outline).toBe("solid");
      expect(focused.outlineWidth).toBeGreaterThanOrEqual(2);
      expect(focused.outlineContrast).toBeGreaterThanOrEqual(3);
      expect(
        focused.clipped,
        "px of outline the bar cuts off",
      ).toBeLessThanOrEqual(0.5);
    }
    // The outline covers the selected tab's bar, so focus must still change
    // the bottom edge.
    await selected.focus();
    expect((await look(selected)).bar).toBeGreaterThan(resting.bar);
  });
}

test("the stop route filters show which are picked without colour", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("nearby/stops/8334");
  const filters = page.locator(".transit-stop-route-filter");
  await expect(filters.nth(1)).toBeVisible();
  await filters.first().click();
  await expect(filters.first()).toHaveAttribute("aria-pressed", "true");
  await expect(filters.nth(1)).toHaveAttribute("aria-pressed", "false");
  await page.mouse.move(0, 0);

  expect(
    (await look(filters.first())).markContrast,
    "a check mark on the picked route",
  ).toBeGreaterThanOrEqual(3);
  expect((await look(filters.nth(1))).markContrast, "none on the others").toBe(
    0,
  );
  await filters.first().hover();
  expect(
    (await look(filters.first())).markContrast,
    "while hovered",
  ).toBeGreaterThanOrEqual(3);
});
