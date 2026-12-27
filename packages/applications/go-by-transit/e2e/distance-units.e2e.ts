// Checks that the Nearby search radius offers distances in the units the page
// shows other distances in: the stop list's straight-line distances. Run with
// `npx nx run @overworld/go-by-transit:pseudo-locale`. See
// docs/internationalization.md.
import { expect, test, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

// English and en-Arab (whose likely region is the United States) measure in
// feet and miles; en-XA, like most locales, in meters and kilometers.
const SYSTEMS = {
  en: "imperial",
  "en-XA": "metric",
  "en-Arab": "imperial",
} as const;

/**
 * Returns the measurement system of the first distance in `text`, from the
 * unit after its number, in English or with the pseudo-locales' accents.
 * en-Arab's invisible marks around the unit are ignored.
 */
function measurementSystem(text: string) {
  const unit = text.replace(/\p{Cf}/gu, "").match(/\d\s*(\p{L}+)/u)?.[1];
  if (unit && /^(?:ft|ƒŧ|mi|ḿī)$/u.test(unit)) return "imperial";
  if (unit && /^(?:k|ķ)?(?:m|ḿ)$/u.test(unit)) return "metric";
  return undefined;
}

/** Waits for the app to render the page and finish loading its data. */
async function ready(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

for (const [locale, system] of Object.entries(SYSTEMS)) {
  test(`the search radius and stop distances are ${system} in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`nearby/simple-routes?lng=${locale}`);
    await ready(page);
    const distance = page.locator(".transit-simple-route-distance small");
    await expect(distance.first()).toBeVisible();
    expect(measurementSystem(await distance.first().innerText())).toBe(system);
    const radius = page.locator("#nearby-search-radius");
    const options = await radius.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
    for (const option of options)
      expect(measurementSystem(option), option).toBe(system);
    // A radius chosen before the units changed must still be one of the
    // options, so the select never shows a blank choice.
    await expect(radius).not.toHaveValue("");
  });
}
