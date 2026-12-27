// Loads every page in both pseudo-locales and fails on text that didn't come
// from the catalog, a wrong <html lang> or dir, and sideways scrolling. Run with
// `npx nx run @overworld/go-by-transit:pseudo-locale`. See docs/internationalization.md.
import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  expectPseudoLocalized,
  findPseudoLocaleProblems,
} from "../../../../tools/i18n/pseudo-locale-page";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";
import {
  expectContentGetsWindow,
  NEARBY_WITH_ROUTE,
  SHORT_VIEWPORT,
} from "./shortViewport";
import {
  isInside,
  isUncovered,
  openVehicleDetails,
  overlap,
} from "./vehicleDetails";
import { STATES } from "./states";
import { cutOffText } from "./textSpacing";

const LOCALES = ["en-XA", "en-Arab"] as const;

/**
 * Returns text without invisible formatting characters: the pseudo-locales'
 * marks around values and en-Arab's right-to-left overrides and Arabic letter
 * marks, and the isolates the app puts around values.
 */
const withoutMarks = (text: string) => text.replace(/\p{Cf}/gu, "");

/** Waits for the app to render the page and finish loading its data. */
async function ready(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

// The page check finds English in the title but not a title shared by every
// page. Each page's title names it, from the catalog, with the stop's name
// from its data.
for (const locale of LOCALES) {
  test(`each page has its own title in ${locale}`, async ({ page }) => {
    const titles = new Set<string>();
    for (const route of ["./", "lines", "stop/8334"]) {
      await page.goto(`${route}?lng=${locale}`);
      await ready(page);
      titles.add(await page.title());
    }
    expect(titles.size).toBe(3);
    await expect(page).toHaveTitle(/Pioneer Square South MAX Station/);
  });
}

// Icons that point along the reading direction mirror in right-to-left languages
// (packages/presentation/ui/src/styles/directional-icons.css); the page check
// can't see icons, so check one here.
for (const [locale, transform] of [
  ["en-XA", "none"],
  ["en-Arab", "matrix(-1, 0, 0, 1, 0, 0)"],
] as const) {
  test(`the back caret ${locale === "en-Arab" ? "mirrors" : "doesn't mirror"} in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`nearby/stops/8334?lng=${locale}`);
    await ready(page);
    await expect(page.locator(".fa-caret-left").first()).toHaveCSS(
      "transform",
      transform,
    );
  });
}

// The page check doesn't plan a trip. TriMet writes planned times as English
// 12-hour text, such as "1:39 PM", and travel modes in English, so check the
// trip options, the chosen trip and its journey directions show them in the
// language's own form, and only route and stop names are marked not to translate.
const PLANNED_TRIP: [string, (page: Page) => Promise<void>][] = [
  ["trip options", async () => {}],
  [
    "chosen trip",
    async (page) => {
      await page.locator("button.transit-planner-option").first().click();
      await expect(
        page.locator(".transit-planner-itinerary-detail li").first(),
      ).toBeVisible();
    },
  ],
  [
    "journey directions",
    async (page) => {
      await page.locator("button.transit-planner-option").first().click();
      await page.locator(".transit-nearby-planner-footer button").click();
      await expect(page.locator(".transit-journey-steps")).toBeVisible();
    },
  ],
];
for (const [state, open] of PLANNED_TRIP) {
  for (const locale of LOCALES) {
    test(`times, modes and directions in the ${state} are localized in ${locale}`, async ({
      page,
    }) => {
      await expectPseudoLocalized(page, "nearby/planner?from=8334&to=7787", {
        locale,
        ready: async (page) => {
          await ready(page);
          await expect(
            page.locator("button.transit-planner-option").first(),
          ).toBeVisible();
          await open(page);
        },
      });
      const main = page.locator("main.main-view");
      await expect(main).not.toContainText(/\d\s*[AP]M\b/);
      const untranslated = await main
        .locator('[translate="no"]')
        .allTextContents();
      expect(
        untranslated.filter((text) =>
          /\d:\d\d|\b(?:Light Rail|Bus|Commuter Rail)\b/.test(text),
        ),
      ).toEqual([]);
      // TriMet also writes directions in English, such as "west". Match them
      // as a whole text, without the marks around an interpolated value, so
      // a stop name such as "Pioneer Square South" doesn't match.
      expect(
        untranslated.filter((text) =>
          /^(?:north|south|east|west|[ns][ew]|in|out|circ|clockwise|counterClock)$/i.test(
            withoutMarks(text).trim(),
          ),
        ),
      ).toEqual([]);
    });
  }
}

for (const { name, route } of PAGES) {
  for (const locale of LOCALES) {
    test(`${name} (${route}) works in ${locale}`, async ({ page }) => {
      await expectPseudoLocalized(page, route, { locale, ready });
    });
  }
}

// The page check doesn't open dialogs. wintermuted-ui's Dialog writes its close
// button's text and name in English unless the app passes its own button, so
// open one and check them too.
for (const locale of LOCALES) {
  test(`the feature flags dialog works in ${locale}`, async ({ page }) => {
    await expectPseudoLocalized(page, "./", {
      locale,
      ready: async (page) => {
        await ready(page);
        await page.locator('footer [aria-haspopup="dialog"]').click();
        await expect(page.getByRole("dialog")).toBeVisible();
      },
    });
  });
}

// A bookmarked stop's heading names the stop, its direction and how far away
// it is. Check it's one message, so a translator can reorder it as a whole,
// with the name and direction isolated so right-to-left text keeps them whole.
for (const locale of ["en", ...LOCALES]) {
  test(`a bookmarked stop's heading is one message in ${locale}`, async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem(
        "BOOKMARKS",
        JSON.stringify({
          8334: {
            id: 8334,
            locid: 8334,
            desc: "Pioneer Square South MAX Station",
            dir: "Eastbound",
            lat: 45.5185,
            lng: -122.6789,
          },
        }),
      ),
    );
    await page.goto(`bookmarks?lng=${locale}`);
    await ready(page);
    const heading = page.locator(".stop-info-header h3");
    const message = heading.locator(".stop-info");
    await expect(message).toContainText(/\d\s*\p{Cf}*(?:ft|ƒŧ|ḿ)/u);
    expect(await heading.textContent()).toBe(
      `8334${await message.textContent()}`,
    );
    const names = await message
      .locator('bdi[translate="no"]')
      .allTextContents();
    expect(names.map(withoutMarks)).toEqual([
      "Pioneer Square South MAX Station",
      "Eastbound",
    ]);
    if (locale === "en")
      await expect(message).toHaveText(
        /^Pioneer Square South MAX Station – Eastbound · \d+ ft away$/,
      );
  });
}

// OpenStreetMap leaves some places unnamed. Their names, their source-listed
// types and the data sources' coverage notes are the app's own text, so check
// they're translated, not marked as data like a real place's name.
for (const locale of LOCALES) {
  test(`an unnamed place's name, type and data coverage are translated in ${locale}`, async ({
    page,
  }) => {
    const heading = page.locator("#selected-place-heading");
    await expectPseudoLocalized(
      page,
      "nearby/places/osm%3Apublic-art%3Anode%3A10299693088",
      {
        locale,
        ready: async (page) => {
          await ready(page);
          await expect(heading).toContainText("10299693088");
          const sources = page.locator("details.transit-places-notices");
          await sources.locator(":scope > summary").click();
          await expect(sources).toHaveAttribute("open");
        },
      },
    );
    await expect(heading).not.toHaveAttribute("translate", "no");
    const data = await page
      .locator('main.main-view [translate="no"]')
      .allTextContents();
    expect(
      data.filter((text) =>
        /\bOSM\b|^\s*sculpture\s*$|OpenStreetMap outing destinations/i.test(
          withoutMarks(text),
        ),
      ),
    ).toEqual([]);
  });
}

/** Opens a react-select menu and waits for its first option. */
async function openOptions(page: Page, input: Locator) {
  await input.click();
  const menu = page.locator(
    `[id="${await input.getAttribute("aria-controls")}"]`,
  );
  await expect(menu.getByRole("option").first()).toBeVisible();
}

// Stop, route, place and address names in search results, select options and
// marker popups are data, so they're marked not to be translated. The page
// check doesn't open these, so open each one and check it.
const NAMES_IN_MENUS: {
  name: string;
  route: string;
  setup?: (page: Page) => Promise<void>;
  open: (page: Page) => Promise<void>;
}[] = [
  {
    name: "the place search results",
    route: "./",
    async open(page) {
      await page.getByRole("searchbox").first().fill("library");
      await expect(
        page.locator(".transit-global-search-popover li").first(),
      ).toBeVisible();
    },
  },
  ...["nearby/simple-routes", "nearby/routes"].map((route) => ({
    name: `the route filter on ${route}`,
    route,
    async open(page: Page) {
      await page.locator(".transit-route-control-button").first().click();
      await openOptions(
        page,
        page
          .locator(".transit-route-control-popover:not([hidden])")
          .getByRole("combobox"),
      );
    },
  })),
  {
    name: "the recent trips",
    route: "nearby/planner",
    async setup(page) {
      await page.addInitScript(() =>
        localStorage.setItem(
          "overworld:recent-journeys",
          JSON.stringify([
            {
              from: { locid: 8334, desc: "Pioneer Square South MAX Station" },
              to: { locid: 7787, desc: "SW 6th & Madison" },
            },
          ]),
        ),
      );
    },
    async open(page) {
      await openOptions(page, page.locator("#planner-recent"));
    },
  },
  {
    name: "a bookmark section's routes",
    route: "bookmarks",
    async setup(page) {
      await page.addInitScript(() => {
        localStorage.setItem(
          "ROUTE_BOOKMARKS_V1",
          JSON.stringify({
            version: 1,
            routes: { 100: { route: 100, desc: "MAX Blue Line", type: "R" } },
          }),
        );
        localStorage.setItem(
          "BOOKMARK_SECTIONS",
          JSON.stringify({
            1: { name: "Commute", order: 0, bookmarkedStops: [] },
          }),
        );
      });
    },
    async open(page) {
      const section = page.locator(".bookmark-section-nav-wrapper");
      await section.locator('button[aria-pressed="false"]').click();
      await openOptions(page, section.getByRole("combobox").nth(1));
    },
  },
  {
    name: "the Board at marker popup",
    route: "nearby/directions?route=100&direction=0&from=8334",
    async open(page) {
      await page.locator(".mapboxgl-marker[aria-label]").focus();
      await page.keyboard.press("Enter");
      await expect(page.locator(".mapboxgl-popup-content")).toBeVisible();
    },
  },
];

for (const { name, route, setup, open } of NAMES_IN_MENUS) {
  for (const locale of LOCALES) {
    test(`names in ${name} are marked not to translate in ${locale}`, async ({
      page,
    }) => {
      await setup?.(page);
      await page.goto(
        `${route}${route.includes("?") ? "&" : "?"}lng=${locale}`,
      );
      await ready(page);
      await open(page);
      expect(await findPseudoLocaleProblems(page, { locale })).toEqual([]);
    });
  }
}

// react-select announces a typed search in its live region with the messages
// MultiSelect builds with t(), but renders each one as a plain string, so the
// query and option names in it can't be marked translate="no". The check skips
// only the values the messages interpolate there; their own text still has to
// come from the catalog.
const REACT_SELECT_LIVE_REGION = {
  selector: "#aria-selection, #aria-focused, #aria-results, #aria-guidance",
  reason: "react-select renders ariaLiveMessages as plain strings",
};

for (const locale of LOCALES) {
  test(`a typed search's announcements come from the catalog in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`nearby/simple-routes?lng=${locale}`);
    await ready(page);
    await page.locator(".transit-route-control-button").first().click();
    const input = page
      .locator(".transit-route-control-popover:not([hidden])")
      .getByRole("combobox");
    await input.pressSequentially("Blue");
    const menu = page.locator(
      `[id="${await input.getAttribute("aria-controls")}"]`,
    );
    await expect(menu.getByRole("option").first()).toBeVisible();
    await expect(page.locator("#aria-results")).toContainText("Blue");
    expect(
      await findPseudoLocaleProblems(page, {
        locale,
        liveRegions: [REACT_SELECT_LIVE_REGION],
      }),
    ).toEqual([]);
  });
}

// The page check doesn't open map popups. A marker popup's close button takes
// focus when it opens, so check it's exposed with a name from the catalog: no
// ASCII letters, as the page check judges text.
for (const locale of LOCALES) {
  test(`the Board at popup's close button is named in ${locale}`, async ({
    page,
  }) => {
    await page.goto(
      `nearby/directions?route=100&direction=0&from=8334&lng=${locale}`,
    );
    await ready(page);
    const marker = page.locator(".mapboxgl-marker[aria-label]");
    await expect(marker).toHaveCount(1);
    await marker.focus();
    await page.keyboard.press("Enter");
    const close = page.locator(".mapboxgl-popup-close-button");
    await expect(close).toBeFocused();
    await expect(close).not.toHaveAttribute("aria-hidden");
    const label = await close.getAttribute("aria-label");
    expect(label).toMatch(/\S/);
    expect(label).not.toMatch(/[A-Za-z]/);
  });
}

// At 400% zoom (320×256) the longer text makes the header and footer taller.
// Check the content still gets the window, not a strip between them.
test.describe("at 320×256", () => {
  test.use({ viewport: SHORT_VIEWPORT });

  for (const { name, route } of [
    { name: "Stop", route: "stop/8334" },
    NEARBY_WITH_ROUTE,
  ]) {
    for (const locale of LOCALES) {
      test(`${name} gives its content the window in ${locale}`, async ({
        page,
      }) => {
        await page.goto(
          `${route}${route.includes("?") ? "&" : "?"}lng=${locale}`,
        );
        await ready(page);
        await expectContentGetsWindow(page);
      });
    }
  }
});

// On a phone the vehicle details open as a sheet over the map controls. Check
// the longer pseudo-locale text keeps Follow trip on the screen and uncovered,
// and the close button stays clear of the heading in either direction.
test.describe("on a phone", () => {
  test.use({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });

  for (const locale of LOCALES) {
    test(`Follow trip works in the vehicle details in ${locale}`, async ({
      page,
    }) => {
      const follow = await openVehicleDetails(page, locale);
      await expect(follow).toBeInViewport({ ratio: 1 });
      await expect.poll(() => isUncovered(follow)).toBe(true);
      const popup = page.locator(".transit-vehicle-popup");
      const close = popup.locator(".mapboxgl-popup-close-button");
      await expect(close).toBeVisible();
      await expect
        .poll(() => overlap(close, popup.locator("strong").first()))
        .toBe(false);
      await follow.tap();
      await expect(
        page.locator(".transit-follow-trip > ol > li").first(),
      ).toBeVisible();
    });
  }
});

// Longer languages make the vehicle details taller. Check that on a desktop
// the map pans so the details and their bus fit inside it, and Follow trip can
// be seen and used.
test.describe("at 1280×800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const locale of ["en", ...LOCALES]) {
    test(`the vehicle details fit inside the map in ${locale}`, async ({
      page,
    }) => {
      const follow = await openVehicleDetails(page, locale, "click");
      const map = page.locator(".transit-nearby-map-canvas");
      await expect
        .poll(() => isInside(page.locator(".transit-vehicle-popup"), map))
        .toBe(true);
      await expect.poll(() => isUncovered(follow)).toBe(true);
    });
  }
});

// Longer languages lengthen the Places layer labels. Check they wrap rather
// than end in an ellipsis.
for (const locale of LOCALES) {
  test(`the Places layer labels show in full in ${locale}`, async ({
    page,
  }) => {
    const panels = STATES.find(({ name }) => name === "Nearby places panels")!;
    await page.goto(`${panels.route}?lng=${locale}`);
    await ready(page);
    await panels.open(page);
    await expect(
      page.locator(".transit-places-layer-label").first(),
    ).toBeVisible();
    expect(await cutOffText(page, ".transit-places-layer-label")).toEqual([]);
  });
}

// The new collection field's label names it in every language. Check it's
// visible text that shows in full on a phone, not a placeholder that the field
// cuts off and that goes away once the user types.
test.describe("the new collection field on a phone", () => {
  test.use({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });

  for (const locale of ["en", ...LOCALES]) {
    test(`has a visible label in ${locale}`, async ({ page }) => {
      await page.goto(`bookmarks?lng=${locale}`);
      await ready(page);
      const form = page.locator(".add-bookmark-section-control");
      const field = form.getByRole("textbox");
      await expect(field).toBeVisible();
      expect(await field.getAttribute("placeholder")).toBeNull();
      const label = form.locator("label");
      await expect(label).toBeVisible();
      expect(
        await field.evaluate((input: HTMLInputElement) =>
          Array.from(input.labels ?? [], (each) => each.textContent),
        ),
      ).toEqual([await label.textContent()]);
      expect(
        await cutOffText(page, ".add-bookmark-section-control label"),
      ).toEqual([]);
      if (locale === "en")
        await expect(label).toHaveText("New collection name");
    });
  }
});
