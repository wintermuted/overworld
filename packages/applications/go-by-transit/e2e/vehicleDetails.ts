import { expect, type Locator, type Page } from "@playwright/test";
import { STATES } from "./states";

/**
 * Returns whether the element at the middle of `control` is the control or
 * inside it, so nothing covers it.
 *
 * @returns `false` if a vehicle refresh replaces the details between finding
 *   `control` and measuring it. Check it with `expect.poll`, which finds the
 *   control again on each try.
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
 *
 * @returns `undefined` while either element has no box, for example while the
 *   map re-renders the popup. Check it with `expect.poll`, which then retries,
 *   and fails as an assertion if the box never appears.
 */
export async function overlap(first: Locator, second: Locator) {
  const [a, b] = [await first.boundingBox(), await second.boundingBox()];
  if (!a || !b) return undefined;
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

/**
 * Returns whether the box of `inner` is inside the box of `outer`, allowing a
 * pixel for rounding, so `outer` doesn't cut any of it off.
 *
 * @returns `undefined` while either element has no box, as {@link overlap}
 *   does.
 */
export async function isInside(inner: Locator, outer: Locator) {
  const [a, b] = [await inner.boundingBox(), await outer.boundingBox()];
  if (!a || !b) return undefined;
  return (
    a.x >= b.x - 1 &&
    a.y >= b.y - 1 &&
    a.x + a.width <= b.x + b.width + 1 &&
    a.y + a.height <= b.y + b.height + 1
  );
}

/**
 * Opens the Nearby page in `locale` with bus 3901 reporting, then taps or
 * clicks Vehicle details for it. Finds controls by class rather than name, so
 * it works in the pseudo-locales. Stub the network first.
 *
 * @param page - The page to open, with its network stubbed.
 * @param locale - The language to open the page in.
 * @param press - How to press Vehicle details: `"tap"`, which needs a touch
 *   screen, or `"click"`. Defaults to `"tap"`.
 * @returns The Follow trip button, which the details focus when they open.
 */
export async function openVehicleDetails(
  page: Page,
  locale: string,
  press: "tap" | "click" = "tap",
) {
  await STATES.find(({ name }) => name === "Vehicle details")!.setup!(page);
  await page.goto(`nearby/simple-routes?lng=${locale}`);
  await page.waitForLoadState("networkidle");
  await page.locator(".transit-vehicle-picker select").selectOption("3901");
  await page.locator(".transit-vehicle-picker button")[press]();
  const follow = page.locator(".transit-vehicle-follow");
  await expect(follow).toBeFocused();
  return follow;
}
