import { expect, type Locator, type Page } from "@playwright/test";
import { stubAlert } from "./alerts";
import { BACKUP_STATES } from "./backupStates";

/**
 * A filed axe violation that a state may have until its issue is fixed.
 */
export interface KnownViolation {
  /** The axe rule ID, such as `aria-required-children`. */
  rule: string;
  /** Matches the CSS selector axe reports for the failing element. */
  target: RegExp;
  /** The URL of the issue that tracks the fix. */
  issue: string;
}

/**
 * A state of a page that only shows after the user opens or closes
 * something, such as a menu, dialog or expandable panel.
 */
export interface AppState {
  /** The state's name in test titles. */
  name: string;
  /** The route to load first, relative to the app's base URL, as in `routes.ts`. */
  route: string;
  /**
   * Prepares the page before it loads, for a state that needs data the
   * default network stubs or an empty browser don't have.
   */
  setup?: (page: Page) => Promise<void>;
  /** Opens the state and waits until it shows. */
  open: (page: Page) => Promise<void>;
  /** Filed violations the check allows in this state. Keep this rare. */
  known?: KnownViolation[];
}

/** Clicks a control and waits until it says it's expanded. */
async function expand(control: Locator) {
  await control.click();
  await expect(control).toHaveAttribute("aria-expanded", "true");
}

/**
 * Opens or closes a `<details>` element with its summary and waits for the
 * new state.
 */
async function toggle(details: Locator, open: boolean) {
  // Click near the start, where the label is, so a control laid over the
  // summary's far end doesn't take the click. The start is the right edge in
  // a right-to-left language.
  const summary = details.locator(":scope > summary");
  const { width, rtl } = await summary.evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    rtl: getComputedStyle(element).direction === "rtl",
  }));
  await summary.click({ position: { x: rtl ? width - 8 : 8, y: 8 } });
  if (open) await expect(details).toHaveAttribute("open");
  else await expect(details).not.toHaveAttribute("open");
}

/**
 * Opens every closed `<details>` element in `scope` and closes every open one,
 * so the check sees the state each one doesn't start in.
 */
async function toggleAll(scope: Locator) {
  const all = scope.locator("details");
  await expect(all.first()).toBeAttached();
  for (const details of await all.all()) {
    if (await details.isVisible())
      await toggle(details, (await details.getAttribute("open")) === null);
  }
}

/**
 * Opens a react-select menu by clicking its input, and waits for the menu
 * the input controls.
 */
async function openSelect(page: Page, input: Locator) {
  await input.click();
  await expect(input).toHaveAttribute("aria-expanded", "true");
  const menu = await input.getAttribute("aria-controls");
  await expect(page.locator(`[id="${menu}"]`)).toBeVisible();
}

/**
 * Opens the header's menu when it's collapsed into a menu button, as it is on
 * a phone-sized screen.
 */
async function openMainMenu(page: Page) {
  const menu = page.locator("button.transit-nav-toggle");
  if (!(await menu.isVisible())) return;
  await expand(menu);
}

/**
 * Waits for the react-select menu that `input` controls to show its notice,
 * such as "No options", and no options.
 */
async function expectNoOptions(page: Page, input: Locator) {
  await expect(input).toHaveAttribute("aria-expanded", "true");
  const menu = page.locator(
    `[id="${await input.getAttribute("aria-controls")}"]`,
  );
  await expect(menu).toHaveText(/\S/);
  await expect(menu.getByRole("option")).toHaveCount(0);
}

/** Answers TriMet's arrivals requests with 503 Service Unavailable. */
export async function failArrivals(page: Page) {
  await page.route(/\/arrivals\/json\//i, (route) =>
    route.fulfill({ status: 503, body: "Service Unavailable" }),
  );
}

/**
 * Answers TriMet's vehicle positions request with one bus near
 * Pioneer Courthouse Square, reported now, and its block status request with
 * the bus's trip, two stops passed and two to go.
 */
async function stubVehicle(page: Page) {
  await page.route("https://developer.trimet.org/ws/v2/vehicles*", (route) => {
    const now = Date.now();
    return route.fulfill({
      json: {
        resultSet: {
          queryTime: now,
          vehicle: [
            {
              vehicleID: 3901,
              type: "bus",
              routeNumber: 15,
              direction: 0,
              tripID: "page-check-trip",
              blockID: 1501,
              longitude: -122.6795,
              latitude: 45.5187,
              bearing: 90,
              signMessage: "15 Belmont/NW 23rd to Gateway TC",
              time: now,
              expires: now + 60_000,
            },
          ],
        },
      },
    });
  });
  await page.route(
    "https://developer.trimet.org/ws/v2/blockStatus*",
    (route) => {
      const now = Date.now();
      const stops = [8343, 8334, 7787, 7788];
      return route.fulfill({
        json: {
          resultSet: {
            queryTime: now,
            location: [
              { locid: 8343, desc: "Pioneer Square North MAX Station" },
              { locid: 8334, desc: "Pioneer Square South MAX Station" },
              { locid: 7787, desc: "SW 6th & Madison" },
              { locid: 7788, desc: "SW 6th & Main" },
            ],
            blockStatus: [
              {
                blockID: 1501,
                trip: [
                  {
                    tripID: "page-check-trip",
                    destination: "Gateway TC",
                    progressFeet: 1200,
                    stop: stops.map((locid, index) => ({
                      locid,
                      stopSequence: index + 1,
                      isPassed: index < 2,
                      status: "estimated",
                      aimedArrival: now + (index - 2) * 120_000,
                      adjustedArrival: now + (index - 2) * 120_000 + 30_000,
                      estimated: true,
                    })),
                  },
                ],
              },
            ],
          },
        },
      });
    },
  );
}

/**
 * Every menu, dialog and expandable panel a user can open with the stubbed
 * data. The accessibility check (accessibility.spec.ts) loads each state's
 * route, opens it and checks the page, so add new ones here.
 */
export const STATES: AppState[] = [
  {
    name: "App switcher",
    route: "./",
    async setup(page) {
      await page.route("https://jnyeholt.io/apps.json", (route) =>
        route.fulfill({
          json: [
            {
              id: "example",
              name: "Example app",
              url: "https://example.jnyeholt.io/",
            },
          ],
          headers: { "access-control-allow-origin": "*" },
        }),
      );
    },
    async open(page) {
      const switcher = page.locator("footer wm-app-switcher");
      await expand(switcher.locator("button"));
      await expect(switcher.locator("nav a").first()).toBeVisible();
    },
  },
  {
    name: "Header menu",
    route: "./",
    async open(page) {
      // The header only collapses into a menu on a narrow screen.
      await page.setViewportSize({ width: 390, height: 844 });
      await openMainMenu(page);
    },
  },
  {
    name: "Time display menu",
    route: "./",
    async open(page) {
      await openMainMenu(page);
      await toggle(page.locator("details.transit-time-menu"), true);
    },
  },
  {
    name: "Places search results",
    route: "./",
    async open(page) {
      await openMainMenu(page);
      await page.getByRole("searchbox").first().fill("library");
      await expect(
        page.locator(".transit-global-search-popover li").first(),
      ).toBeVisible();
    },
  },
  {
    name: "Feature flags dialog",
    route: "./",
    async open(page) {
      await page.locator('footer [aria-haspopup="dialog"]').click();
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  {
    name: "Home map preview",
    route: "./",
    async open(page) {
      await expand(page.locator(".transit-search-links button[aria-expanded]"));
    },
  },
  {
    name: "Service alert details",
    route: "./",
    setup: stubAlert,
    async open(page) {
      // The first route or stop alert starts open, so open the rest rather
      // than toggling it shut.
      const alerts = page.locator("#homepage-alerts details");
      await expect(alerts.first()).toHaveAttribute("open");
      for (const details of await alerts.all())
        if ((await details.getAttribute("open")) === null)
          await toggle(details, true);
    },
  },
  {
    name: "Line alerts",
    route: "lines/100",
    setup: stubAlert,
    async open(page) {
      await expect(page.locator(".route-alerts-wrapper li")).toHaveCount(2);
    },
  },
  {
    name: "Stop alerts",
    route: "stop/8334",
    setup: stubAlert,
    async open(page) {
      await expect(
        page.locator(".transit-alerts-card-heading + div .wm-card-text"),
      ).toHaveCount(2);
    },
  },
  {
    name: "Stop catalog notes",
    route: "stops",
    async open(page) {
      await toggle(page.locator("details.transit-stop-catalog-about"), true);
    },
  },
  {
    name: "Stop arrivals unavailable",
    route: "stop/8334",
    setup: failArrivals,
    async open(page) {
      await expect(
        page.locator('.transit-container[role="alert"] button'),
      ).toBeVisible();
    },
  },
  {
    name: "Trip planner stop suggestions",
    route: "planner",
    async open(page) {
      const input = page.getByRole("combobox").first();
      await input.fill("Pioneer");
      await expect(input).toHaveAttribute("aria-expanded", "true");
      const menu = await input.getAttribute("aria-controls");
      await expect(
        page.locator(`[id="${menu}"]`).getByRole("option").first(),
      ).toBeVisible();
    },
  },
  {
    name: "Trip planner stop search with no matches",
    route: "planner",
    async open(page) {
      const input = page.getByRole("combobox").first();
      await input.fill("Qqqqq");
      await expectNoOptions(page, input);
    },
  },
  {
    name: "Trip planner recent trips",
    // Recent trips are only offered in the Nearby planner.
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
      await openSelect(page, page.locator("#planner-recent"));
    },
  },
  {
    name: "Nearby route filter",
    route: "nearby/simple-routes",
    async open(page) {
      await expand(page.locator(".transit-route-control-button").first());
      await openSelect(
        page,
        page
          .locator(".transit-route-control-popover:not([hidden])")
          .getByRole("combobox"),
      );
    },
  },
  {
    name: "Nearby route sort",
    route: "nearby/simple-routes",
    async open(page) {
      await expand(page.locator(".transit-route-control-button").nth(1));
    },
  },
  {
    name: "Nearby route groups",
    route: "nearby/simple-routes",
    async open(page) {
      await toggleAll(page.locator(".transit-route-groups"));
    },
  },
  {
    name: "Nearby route details",
    route: "nearby/simple-routes",
    async open(page) {
      await page.locator(".transit-simple-route-details-link").first().click();
      const details = page.locator(".transit-route-info");
      await expect(details).toBeVisible();
      await toggleAll(details);
    },
  },
  {
    name: "Nearby routes filter",
    route: "nearby/routes",
    async open(page) {
      await expand(page.locator(".transit-route-control-button").first());
      await openSelect(
        page,
        page
          .locator(".transit-route-control-popover:not([hidden])")
          .getByRole("combobox"),
      );
    },
  },
  {
    name: "Nearby stop departures",
    route: "nearby/stops/8334",
    async open(page) {
      await toggle(page.locator("details#stop-departures"), false);
    },
  },
  {
    name: "Nearby destination picker",
    route: "nearby/directions?route=100&direction=0&from=8334",
    async open(page) {
      await expand(page.locator("#trip-destination"));
    },
  },
  {
    name: "Nearby Board at marker popup",
    route: "nearby/directions?route=100&direction=0&from=8334",
    async open(page) {
      const marker = page.locator(".mapboxgl-marker[aria-label]");
      await marker.focus();
      await page.keyboard.press("Enter");
      await expect(marker).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(".mapboxgl-popup-close-button")).toBeFocused();
    },
  },
  {
    name: "Nearby route arrival panels",
    route: "nearby/simple-routes/100?stop=8334&direction=0",
    async open(page) {
      await toggleAll(page.locator(".transit-nearby-results"));
    },
  },
  {
    name: "Nearby places panels",
    route: "nearby/places",
    async open(page) {
      const sections = page.locator("details.transit-places-section");
      await expect(sections.first()).toBeVisible();
      for (const details of await sections.all()) {
        if ((await details.getAttribute("open")) === null)
          await toggle(details, true);
      }
      await expand(page.locator(".transit-places-group-toggle").first());
    },
  },
  {
    name: "Nearby places help",
    route: "nearby/places",
    async open(page) {
      await page
        .locator(".transit-detail-header .transit-places-help-trigger")
        .focus();
      await expect(page.getByRole("tooltip")).toBeVisible();
    },
  },
  {
    name: "Nearby place sources",
    route: "nearby/places",
    async open(page) {
      await toggle(page.locator("details.transit-places-notices"), true);
    },
  },
  {
    name: "Nearby map layer lists",
    route: "nearby/places",
    async open(page) {
      const section = page
        .locator("details.transit-places-section")
        .filter({ has: page.locator(".transit-places-map-layers") });
      if ((await section.getAttribute("open")) === null)
        await toggle(section, true);
      // Small layers, so loading them doesn't hold up the check. The lists
      // show once each layer's data has loaded.
      for (const id of ["neighborhoods", "crossing-deficiencies"])
        await section.locator(`input[type="checkbox"][value="${id}"]`).check();
      const lists = section.locator("details.transit-places-layer-area");
      await expect(lists).toHaveCount(2, { timeout: 20_000 });
      for (const list of await lists.all()) {
        await toggle(list, true);
        // An area without crossing deficiencies says so instead of listing.
        await expect(
          list.locator(":scope > ul > li, :scope > p").first(),
        ).toBeVisible();
      }
    },
  },
  {
    name: "Nearby search around a stop or place",
    route: "nearby/simple-routes",
    async open(page) {
      const search = page.locator(".transit-nearby-area-search > details");
      await toggle(search, true);
      await search.getByRole("searchbox").fill("pioneer square");
      // The stops list comes before the places list.
      await expect(
        search.getByRole("list").first().getByRole("button"),
      ).toHaveCount(2);
    },
  },
  {
    name: "Vehicle details",
    route: "nearby/simple-routes",
    setup: stubVehicle,
    async open(page) {
      await page.locator(".transit-vehicle-picker select").selectOption("3901");
      await page.locator(".transit-vehicle-picker button").click();
      await expect(
        page.locator('.transit-vehicle-popup [role="group"]'),
      ).toBeVisible();
    },
  },
  {
    name: "Followed vehicle trip",
    route: "nearby/simple-routes",
    setup: stubVehicle,
    async open(page) {
      await page.locator(".transit-vehicle-picker select").selectOption("3901");
      await page.locator(".transit-vehicle-picker button").click();
      await page.locator(".transit-vehicle-follow").click();
      const trip = page.locator(".transit-follow-trip");
      await expect(trip.locator(":scope > ol > li").first()).toBeVisible();
      await toggleAll(trip);
    },
  },
  {
    name: "Bus lines",
    route: "lines/bus",
    async open(page) {
      const toggles = page.locator(".collapsible-pane-toggle");
      await expect(toggles.first()).toBeVisible();
      for (const control of await toggles.all()) await control.click();
    },
  },
  {
    name: "Bookmark section editing",
    route: "bookmarks",
    async open(page) {
      await page.locator(".add-bookmark-name-input").fill("Commute");
      await page.locator("#button-addon2").click();
      const section = page.locator(".bookmark-section-nav-wrapper");
      await section.locator("button[aria-pressed]").click();
      // The stops picker comes before the routes picker. With no bookmarked
      // stops, its menu shows only "No options".
      const input = section.getByRole("combobox").first();
      await input.click();
      await expectNoOptions(page, input);
    },
  },
  ...BACKUP_STATES,
];
