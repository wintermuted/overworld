// WCAG 1.4.12 Text Spacing: with wider line, paragraph, letter and word
// spacing, text must still show in full. Check the arrival signs and the Places
// layer labels, which used to end in an ellipsis.
import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { STATES } from "./states";
import { applyTextSpacing, cutOffText } from "./textSpacing";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL, isMobile }) => {
  // The narrowest phone width the app supports.
  if (isMobile) await page.setViewportSize({ width: 360, height: 740 });
  await stubNetwork(page, new URL(baseURL).origin);
});

test("arrival signs show in full with text spacing", async ({ page }) => {
  await page.goto("nearby/stops/8334");
  const signs = page.locator(".transit-stop-arrival-sign");
  await expect(signs.first()).toBeVisible();
  await applyTextSpacing(page);
  expect(await cutOffText(page, ".transit-stop-arrival-sign")).toEqual([]);
});

test("Places layer labels show in full with text spacing", async ({ page }) => {
  const state = STATES.find(({ name }) => name === "Nearby places panels")!;
  await page.goto(state.route);
  await state.open(page);
  await expect(
    page.locator(".transit-places-layer-label").first(),
  ).toBeVisible();
  await applyTextSpacing(page);
  expect(await cutOffText(page, ".transit-places-layer-label")).toEqual([]);
});
