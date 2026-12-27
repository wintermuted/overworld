// Shows each tooltip in the Nearby route panel and fails when part of it is
// cut off: past the window, or past an element that clips its overflow, such
// as the panel's scroll area. Runs with the pseudo-locale checks, so it covers
// en-Arab, where the panel's inline end is on the left.
import { expect, test, type Locator } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

/**
 * Returns what cuts off part of `tooltip`: "the window", or the tag and class
 * of each ancestor whose visible area it reaches past. Empty when it all
 * shows.
 */
function cutOffBy(tooltip: Locator) {
  return tooltip.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const reachesPast = (
      left: number,
      top: number,
      right: number,
      bottom: number,
    ) =>
      box.left < left - 0.5 ||
      box.top < top - 0.5 ||
      box.right > right + 0.5 ||
      box.bottom > bottom + 0.5;
    const clippers: string[] = [];
    if (reachesPast(0, 0, innerWidth, innerHeight)) clippers.push("the window");
    for (
      let parent = element.parentElement;
      parent;
      parent = parent.parentElement
    ) {
      const { overflowX, overflowY } = getComputedStyle(parent);
      if (overflowX === "visible" && overflowY === "visible") continue;
      // The visible area is the padding box less any scroll bar.
      const outer = parent.getBoundingClientRect();
      const left = outer.left + parent.clientLeft;
      const top = outer.top + parent.clientTop;
      if (
        reachesPast(
          left,
          top,
          left + parent.clientWidth,
          top + parent.clientHeight,
        )
      ) {
        clippers.push(
          `${parent.tagName.toLowerCase()}.${parent.classList.value}`,
        );
      }
    }
    return clippers;
  });
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 360, height: 740 },
]) {
  test.describe(`at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    for (const locale of ["en", "en-XA", "en-Arab"]) {
      test(`the Nearby route panel's tooltips show in full in ${locale}`, async ({
        page,
      }) => {
        await page.goto(
          `nearby/simple-routes/100?stop=8334&direction=0&lng=${locale}`,
        );
        const buttons = page.locator(".transit-stop-action-buttons button");
        await expect(buttons).toHaveCount(2);
        const tooltip = page.getByRole("tooltip");
        for (const button of await buttons.all()) {
          for (const show of ["hover", "focus"] as const) {
            await button[show]();
            await expect(tooltip).toBeVisible();
            expect(await cutOffBy(tooltip), await tooltip.innerText()).toEqual(
              [],
            );
            await page.mouse.move(0, 0);
            await button.blur();
            await expect(tooltip).toBeHidden();
          }
        }
      });
    }
  });
}
