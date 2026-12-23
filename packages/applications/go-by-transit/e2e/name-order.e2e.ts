// Checks that TriMet's route and direction names keep their own order in every
// language. In a right-to-left page, "15-Belmont/NW 23rd" otherwise reads
// "Belmont/NW 23rd-15". Run with
// `npx nx run @overworld/go-by-transit:pseudo-locale`. See
// docs/internationalization.md.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { openVehicleDetails } from "./vehicleDetails";

/** Waits for the app to render the page and finish loading its data. */
async function ready(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

/**
 * Returns, for each element, whether the number its text starts with, such as
 * the "15" of "15-Belmont/NW 23rd", is shown to the left of the first word
 * after it, as left-to-right text is.
 */
function numberLeadsName(names: Locator) {
  return names.evaluateAll((elements) =>
    elements.map((element) => {
      const text = document
        .createTreeWalker(element, NodeFilter.SHOW_TEXT)
        .nextNode()!;
      const range = document.createRange();
      const left = (offset: number) => {
        range.setStart(text, offset);
        range.setEnd(text, offset + 1);
        return range.getBoundingClientRect().left;
      };
      return left(0) < left(text.textContent!.search(/\p{L}/u));
    }),
  );
}

test.use({
  geolocation: PORTLAND,
  permissions: ["geolocation"],
  viewport: { width: 1280, height: 800 },
});

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

for (const locale of ["en", "en-XA", "en-Arab"]) {
  test.describe(`route names in ${locale}`, () => {
    test("the vehicle details keep the route, direction and sign in order", async ({
      page,
    }) => {
      await openVehicleDetails(page, locale, "click");
      const names = page
        .locator(".transit-vehicle-popup dd")
        .filter({ hasText: /^15[- ]Belmont/ });
      await expect(names).toHaveText([
        "15-Belmont/NW 23rd",
        "15-Belmont/NW 23rd to City Center",
        "15 Belmont/NW 23rd to Gateway TC",
      ]);
      expect(await numberLeadsName(names)).toEqual([true, true, true]);
    });

    test("the Nearby directions header keeps the direction in order", async ({
      page,
    }) => {
      await page.goto(`nearby/directions?route=15&direction=0&lng=${locale}`);
      await ready(page);
      const subtitle = page.locator(".transit-detail-subtitle");
      await expect(subtitle).toHaveText("15-Belmont/NW 23rd to City Center");
      expect(await numberLeadsName(subtitle)).toEqual([true]);
    });
  });
}
