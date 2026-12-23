import { expect, type Locator, type Page } from "@playwright/test";
import { STATES } from "./states";

/**
 * Returns whether the element at the middle of `control` is the control or
 * inside it, so nothing covers it.
 */
export function isUncovered(control: Locator) {
  return control.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return !!hit && element.contains(hit);
  });
}

/**
 * Returns whether the boxes of `first` and `second` overlap, so one covers
 * part of the other.
 */
export async function overlap(first: Locator, second: Locator) {
  const [a, b] = [await first.boundingBox(), await second.boundingBox()];
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

/**
 * Opens the Nearby page in `locale` with bus 3901 reporting, then taps
 * Vehicle details for it. Finds controls by class rather than name, so it
 * works in the pseudo-locales. Stub the network first.
 *
 * @returns The Follow trip button, which the details focus when they open.
 */
export async function openVehicleDetails(page: Page, locale: string) {
  await STATES.find(({ name }) => name === "Vehicle details")!.setup!(page);
  await page.goto(`nearby/simple-routes?lng=${locale}`);
  await page.waitForLoadState("networkidle");
  await page.locator(".transit-vehicle-picker select").selectOption("3901");
  await page.locator(".transit-vehicle-picker button").tap();
  const follow = page.locator(".transit-vehicle-follow");
  await expect(follow).toBeFocused();
  return follow;
}
