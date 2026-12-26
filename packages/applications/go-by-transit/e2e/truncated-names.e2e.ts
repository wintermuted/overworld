// Checks that data cut off with an ellipsis, such as a stop, route or place
// name, keeps its start and loses its end in every language, as in English.
// Run with `npx nx run @overworld/go-by-transit:pseudo-locale`. See
// docs/internationalization.md.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

const LOCALES = ["en-XA", "en-Arab"] as const;

/** Waits for the app to render the page and finish loading its data. */
async function ready(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

/**
 * Narrows an element that cuts off its text, so its text overflows by about
 * two characters whatever fonts the machine has. The checks below are about
 * which end an ellipsis cuts, and a narrower default font, such as the one in
 * CI's Playwright image, can otherwise fit a name with nothing cut off.
 */
async function overflow(box: Locator) {
  await box.evaluate((element) => {
    const range = document.createRange();
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let left = Infinity;
    let right = -Infinity;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      if (rect.width > 0) {
        left = Math.min(left, rect.left);
        right = Math.max(right, rect.right);
      }
    }
    const em = parseFloat(getComputedStyle(element).fontSize);
    const width = element.getBoundingClientRect().width;
    element.style.maxWidth = `${Math.min(width, right - left - 2 * em)}px`;
  });
}

/**
 * Returns whether the first and last characters of an element's text are cut
 * off by its box: -1 at its left edge, 1 at its right edge, 0 not at all.
 *
 * @param name - The element whose text to check.
 * @param clip - An element around it that can also cut it off, such as a line
 *   that ends with it. Defaults to none, so only the element's own box counts.
 */
async function textEnds(name: Locator, clip?: Locator) {
  const bounds = await clip?.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    return { left, right };
  });
  return name.evaluate((element, bounds) => {
    const own = element.getBoundingClientRect();
    const box = {
      left: Math.max(own.left, bounds?.left ?? -Infinity),
      right: Math.min(own.right, bounds?.right ?? Infinity),
    };
    const range = document.createRange();
    const side = (node: Node, offset: number) => {
      range.setStart(node, offset);
      range.setEnd(node, offset + 1);
      const { left, right } = range.getBoundingClientRect();
      return left < box.left - 1 ? -1 : right > box.right + 1 ? 1 : 0;
    };
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const first = walker.nextNode()!;
    let last = first;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      last = node;
    }
    return {
      first: side(first, 0),
      last: side(last, last.textContent!.length - 1),
    };
  }, bounds);
}

// Stop and route names are TriMet data in Latin script. Cut off in a
// right-to-left page, they still keep their start, as in English.
for (const locale of ["en", ...LOCALES]) {
  test.describe(`truncated names in ${locale}`, () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("the stop header keeps the name's start", async ({ page }) => {
      await page.goto(`nearby/stops/8334?lng=${locale}`);
      await ready(page);
      const heading = page.locator(".transit-detail-header h2");
      await expect(heading).toHaveText("Pioneer Square South MAX Station");
      await overflow(heading);
      expect(await textEnds(heading)).toEqual({ first: 0, last: 1 });
    });

    test("the route list keeps the name's start", async ({ page }) => {
      await page.goto(`nearby/simple-routes?lng=${locale}`);
      await ready(page);
      const name = page.locator(
        '.transit-simple-route-heading [title="Portland Streetcar - NS Line"]',
      );
      await overflow(name);
      expect(await textEnds(name)).toEqual({ first: 0, last: 1 });
    });

    test("a short route name lines up with its row", async ({ page }) => {
      await page.goto(`nearby/simple-routes?lng=${locale}`);
      await ready(page);
      const names = page.locator(".transit-simple-route-heading > [title]");
      await expect(names.first()).toBeVisible();
      const gaps = await names.evaluateAll((names) => {
        const name = names.find(
          (n) => n.clientWidth > 0 && n.scrollWidth <= n.clientWidth,
        )!;
        const box = name.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(name);
        const text = range.getBoundingClientRect();
        return { start: text.left - box.left, end: box.right - text.right };
      });
      const [start, end] =
        locale === "en-Arab" ? [gaps.end, gaps.start] : [gaps.start, gaps.end];
      expect(start).toBeLessThan(1);
      expect(end).toBeGreaterThan(10);
    });

    // Place names and addresses are data from the place catalog. The search
    // results and saved places cut them off on a phone.
    test.describe("at 360×740", () => {
      test.use({ viewport: { width: 360, height: 740 } });

      test("a place search result keeps its name's and address's start", async ({
        page,
      }) => {
        await page.goto(`./?lng=${locale}`);
        await ready(page);
        await page.getByRole("searchbox").first().fill("library");
        const results = page.locator(".transit-global-search-popover");
        const name = results.locator("strong", {
          hasText: "Cedar Mill Community Library at Bethany",
        });
        await overflow(name);
        expect(await textEnds(name)).toEqual({ first: 0, last: 1 });
        // The address ends a line that starts with the place's category.
        const line = results.locator("small", {
          hasText: "10723 SW Capitol Highway 97219",
        });
        await overflow(line);
        expect(await textEnds(line.locator('[translate="no"]'), line)).toEqual({
          first: 0,
          last: 1,
        });
      });

      test("a saved place keeps its name's start", async ({ page }) => {
        const saved = "Tom McCall Waterfront Park and Esplanade Natural Area";
        await page.addInitScript(
          (name) =>
            localStorage.setItem(
              "SAVED_PLACES_V1",
              JSON.stringify([
                { id: "portland:park:1", name, category: "parks" },
              ]),
            ),
          saved,
        );
        await page.goto(`bookmarks?lng=${locale}`);
        await ready(page);
        const name = page.locator(".bookmark-places-list strong");
        await expect(name).toHaveText(saved);
        await overflow(name);
        expect(await textEnds(name)).toEqual({ first: 0, last: 1 });
      });
    });
  });
}
