import { expect, test, type Locator } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/** Whether the element at the middle of `control` is the control or inside it. */
function isUncovered(control: Locator) {
  return control.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return !!hit && element.contains(hit);
  });
}

test("the time display menu closes when focus moves to the Places search", async ({
  page,
  baseURL,
  isMobile,
}) => {
  test.skip(isMobile, "the Places search is on its own row on a phone");
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("");
  await page.waitForLoadState("networkidle");
  const menu = page.locator("details.transit-time-menu");
  const summary = menu.locator("summary");

  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("open");

  await page.keyboard.press("Shift+Tab");
  await expect(
    page.getByRole("searchbox", { name: "Search all places" }),
  ).toBeFocused();

  await page.keyboard.press("Tab");
  const close = page.getByRole("button", { name: "Close Places search" });
  await expect(close).toBeFocused();
  expect(await isUncovered(close)).toBe(true);
  await expect(menu).not.toHaveAttribute("open");
});
