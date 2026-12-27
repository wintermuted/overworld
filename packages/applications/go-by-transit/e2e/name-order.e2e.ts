// Checks that TriMet's route and direction names, and a stop's coordinates,
// keep their own order in every language. In a right-to-left page,
// "15-Belmont/NW 23rd" otherwise reads "Belmont/NW 23rd-15". Run with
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

/**
 * Returns, for each element, whether the characters of its text are drawn in
 * the order they're written, as they are on their own in a left-to-right page:
 * each one to the right of the one before it, or on a later line.
 */
function drawnInOrder(elements: Locator) {
  return elements.evaluateAll((elements) =>
    elements.map((element) => {
      const range = document.createRange();
      const rects: DOMRect[] = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent!;
        for (let offset = 0; offset < text.length; offset++) {
          if (/\s/.test(text[offset]!)) continue;
          range.setStart(node, offset);
          range.setEnd(node, offset + 1);
          rects.push(range.getBoundingClientRect());
        }
      }
      return rects.every((rect, index) => {
        const before = rects[index - 1];
        return (
          !before ||
          rect.top > before.top + before.height / 2 ||
          rect.left > before.left
        );
      });
    }),
  );
}

/**
 * Returns, for each element whose text ends a stop's name with its ID in
 * brackets, whether the ID is drawn after the name in the page's reading
 * direction: on a later line, or on the same line to the right of the name's
 * last letter in a left-to-right page and to the left of it in a right-to-left
 * one. Skips elements without an ID.
 */
function idFollowsName(elements: Locator) {
  return elements.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const text = document
        .createTreeWalker(element, NodeFilter.SHOW_TEXT)
        .nextNode()!;
      const content = text.textContent!;
      const id = content.search(/\(\p{Cf}*\d/u);
      if (id < 0) return [];
      const range = document.createRange();
      const rect = (offset: number) => {
        range.setStart(text, offset);
        range.setEnd(text, offset + 1);
        return range.getBoundingClientRect();
      };
      const name = rect(content.slice(0, id).search(/\p{L}\P{L}*$/u));
      const digit = rect(id + content.slice(id).search(/\d/));
      if (Math.abs(digit.top - name.top) > name.height / 2)
        return [digit.top > name.top];
      return [
        getComputedStyle(element).direction === "rtl"
          ? digit.right <= name.left
          : digit.left >= name.right,
      ];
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

    test("the trip planner's stop suggestions keep stop and route names in order", async ({
      page,
    }) => {
      await page.goto(`planner?lng=${locale}`);
      await ready(page);
      const input = page.getByRole("combobox").first();
      await input.fill("Pioneer");
      const menu = page.locator(
        `[id="${await input.getAttribute("aria-controls")}"]`,
      );
      const names = menu
        .locator(".transit-planner-stop-route")
        .filter({ hasText: "15-Belmont/NW 23rd" });
      await expect(names.first()).toBeVisible();
      expect(await drawnInOrder(names)).not.toContain(false);
      const stops = menu
        .getByRole("option")
        .locator(':scope > span[translate="no"]')
        .filter({ hasText: "MAX Station" });
      await expect(stops.first()).toBeVisible();
      const order = await idFollowsName(stops);
      expect(order.length).toBeGreaterThan(0);
      expect(order).not.toContain(false);
    });

    test("a chosen trip shows each stop's ID after its name", async ({
      page,
    }) => {
      await page.goto(`nearby/planner?from=8334&to=7787&lng=${locale}`);
      await ready(page);
      await page.locator("button.transit-planner-option").first().click();
      const stops = page.locator(
        '.transit-planner-endpoint > span[translate="no"]',
      );
      await expect(stops.first()).toBeVisible();
      const order = await idFollowsName(stops);
      expect(order.length).toBeGreaterThan(0);
      expect(order).not.toContain(false);
    });

    test("the stop page keeps its coordinates in order", async ({ page }) => {
      await page.goto(`stop/8334?lng=${locale}`);
      await ready(page);
      const coordinates = page
        .locator('[translate="no"]')
        .filter({ hasText: /^45\.5185 \/ -122\.6789$/ });
      await expect(coordinates).toHaveCount(1);
      expect(await drawnInOrder(coordinates)).toEqual([true]);
    });
  });
}
