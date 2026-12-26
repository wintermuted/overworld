// Hovers a sidewalk on the Nearby places map and checks its popup: codes from
// the source's code list show as catalog labels, and any other code shows as
// data. Run with `npx nx run @overworld/go-by-transit:pseudo-locale`. See
// docs/internationalization.md.
import { expect, test, type Page } from "@playwright/test";
import { findPseudoLocaleProblems } from "../../../../tools/i18n/pseudo-locale-page";
import { PORTLAND, stubNetwork } from "./network";

/** The map area the fixture tile covers, west, south, east and north. */
const BOUNDS = [-122.69, 45.51, -122.66, 45.53];
/** The fixture tile's file name, in the form the index requires. */
const TILE = "sidewalks-0-0-0000000e2e00.json";
/**
 * One sidewalk that covers the whole map, with a type code the source doesn't
 * list and a known material and ramp style.
 */
const SIDEWALK = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "portland:sidewalks:1",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [BOUNDS[0], BOUNDS[1]],
            [BOUNDS[2], BOUNDS[1]],
            [BOUNDS[2], BOUNDS[3]],
            [BOUNDS[0], BOUNDS[3]],
            [BOUNDS[0], BOUNDS[1]],
          ],
        ],
      },
      properties: { sidewalkType: "SW", material: "CONC", rampStyle: "NONE" },
    },
  ],
};
/** A shared Places view with only the Sidewalks layer, zoomed in downtown. */
const ROUTE =
  "nearby/places?view=1&categories=&layers=sidewalks&map=-122.6765,45.5185,16";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.route("**/data/places/sidewalks.json", async (route) => {
    const index = await (await route.fetch()).json();
    await route.fulfill({
      json: {
        ...index,
        count: 1,
        tiles: [{ file: TILE, bounds: BOUNDS, count: 1 }],
      },
    });
  });
  await page.route(`**/data/places/${TILE}`, (route) =>
    route.fulfill({ json: SIDEWALK }),
  );
});

/** Hovers the map until the sidewalk's popup shows, and returns its content. */
async function openSidewalkPopup(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
  const canvas = page.locator("canvas.mapboxgl-canvas");
  const popup = page.locator(
    ".transit-place-hover-popup .mapboxgl-popup-content",
  );
  // Right of the middle, clear of the location marker, which is drawn over
  // the map to its left.
  await expect(async () => {
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    const x = box.x + box.width * 0.75,
      y = box.y + box.height * 0.3;
    await page.mouse.move(x, y);
    await page.mouse.move(x + 2, y + 2);
    await expect(popup).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
  return popup;
}

test("a sidewalk's popup names known codes in en", async ({ page }) => {
  await page.goto(`${ROUTE}&lng=en`);
  const popup = await openSidewalkPopup(page);
  await expect(popup.locator("p")).toHaveText([
    "Type: SW",
    "Material: Concrete",
    "Ramp style: No ramps",
  ]);
  await expect(popup.locator('[translate="no"]')).toHaveText(["SW"]);
});

for (const locale of ["en-XA", "en-Arab"] as const) {
  test(`a sidewalk's popup names known codes in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`${ROUTE}&lng=${locale}`);
    const popup = await openSidewalkPopup(page);
    // Only the unknown code is data. The page check fails any other English.
    await expect(popup.locator('[translate="no"]')).toHaveText(["SW"]);
    await expect(popup).not.toContainText(/CONC|NONE/);
    expect(
      await findPseudoLocaleProblems(page, {
        locale,
        allow: ["Close dialog", "Close"],
      }),
    ).toEqual([]);
  });
}
