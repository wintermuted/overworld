import { vi } from "vitest";
import { ThemeProvider } from "@wintermuted/ui-react";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { StopLocation } from "../api/trimet/interfaces/types";
import BookmarkButton from "../component/buttons/BookmarkButton";
import AppFooter from "../component/footer/AppFooter";
import {
  FeatureFlagsProvider,
  useFeatureFlags,
} from "../component/feature-flags/FeatureFlags";
import AddBookmarkSectionControl from "../view/bookmarks/component/bookmarkSections/AddBookmarkSectionControl";
import BookmarksInSectionSelectionHandler from "../view/bookmarks/component/bookmarkSections/sectionSelector/BookmarksInSectionSelectionHandler";
import MainNavigationMenu from "../view/mainNav/components/MainNavigationMenu";
import AllAlertsCard from "../view/home/AllAlertsCard";
import { SearchRadiusSelection } from "../view/nearby/components/SearchRadiusSelection";
import i18n from "../i18n/config";

const stop: StopLocation = {
  locid: 368,
  desc: "SW Broadway & Main",
  dir: "Eastbound",
  lat: 45.52,
  lng: -122.68,
};

// en-Arab writes each word right to left, between Arabic letter marks, and
// groups digits with a narrow no-break space, as in "1 000 ƒŧ".
const ARAB_FEET = "\u061C\u202Eƒŧ\u202C\u061C";

function FeatureFlagState() {
  const { walkingEnabled } = useFeatureFlags();
  return <output data-walking-enabled={walkingEnabled} />;
}

describe("Wintermuted control integration", () => {
  let container: HTMLDivElement;
  let root: Root;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    localStorage.clear();
    window.matchMedia = (media) => ({
      media,
      matches: false,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: () => false,
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    window.matchMedia = originalMatchMedia;
  });

  it("offers labeled radius choices and forwards changes without an inert search action", () => {
    const handleRadiusSelectionChange = vi.fn(
      (event: React.ChangeEvent<HTMLSelectElement>) => event.target.value,
    );
    act(() =>
      root.render(
        <SearchRadiusSelection
          radiusSize={1000}
          handleRadiusSelectionChange={handleRadiusSelectionChange}
        />,
      ),
    );
    const select = container.querySelector("select");
    expect(container.querySelector("label").htmlFor).toBe(select.id);
    expect(select.value).toBe("1000");
    expect(Array.from(select.options).map((option) => option.value)).toEqual([
      "250",
      "500",
      "750",
      "1000",
      "1500",
      "2000",
      "2500",
      "5000",
    ]);
    expect(select.selectedOptions[0].textContent).toBe("1,000 ft");
    expect(container.querySelector("button")).toBeNull();
    act(() => {
      select.value = "2500";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(handleRadiusSelectionChange).toHaveBeenCalledTimes(1);
    expect(handleRadiusSelectionChange).toHaveReturnedWith("2500");
  });

  it.each([
    [
      "en-XA",
      "984",
      ["100 ḿ", "200 ḿ", "300 ḿ", "500 ḿ", "750 ḿ", "1 ķḿ", "1.5 ķḿ"],
      ["328", "656", "984", "1640", "2461", "3281", "4921"],
    ],
    [
      "en-Arab",
      "1000",
      [
        `250 ${ARAB_FEET}`,
        `500 ${ARAB_FEET}`,
        `750 ${ARAB_FEET}`,
        `1\u202F000 ${ARAB_FEET}`,
        `1\u202F500 ${ARAB_FEET}`,
        `2\u202F000 ${ARAB_FEET}`,
        `2\u202F500 ${ARAB_FEET}`,
        `5\u202F000 ${ARAB_FEET}`,
      ],
      ["250", "500", "750", "1000", "1500", "2000", "2500", "5000"],
    ],
  ])(
    "offers radius choices in the units %s shows other distances in",
    async (language, radius, labels, values) => {
      await i18n.changeLanguage(language);
      try {
        act(() =>
          root.render(
            <SearchRadiusSelection
              radiusSize={Number(radius)}
              handleRadiusSelectionChange={vi.fn()}
            />,
          ),
        );
        const select = container.querySelector("select");
        const options = Array.from(select.options);
        expect(options.map((option) => option.textContent)).toEqual(labels);
        expect(options.map((option) => option.value)).toEqual(values);
        expect(select.value).toBe(radius);
      } finally {
        await i18n.changeLanguage("en");
      }
    },
  );

  it("preserves bookmark callbacks and exposes the saved state", () => {
    const onBookmarkClick = vi.fn();
    const render = (saved: boolean) =>
      act(() =>
        root.render(
          <BookmarkButton
            stopLocation={stop}
            stopIsBookmarked={saved}
            onBookmarkClick={onBookmarkClick}
          />,
        ),
      );

    render(false);
    const button = container.querySelector("button");
    expect(button.getAttribute("aria-label")).toBe("Bookmark this stop");
    act(() => button.click());
    expect(onBookmarkClick.mock.calls[0].slice(0, 2)).toEqual([stop, false]);

    render(true);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(button.getAttribute("aria-label")).toBe("Remove stop bookmark");
  });

  it("creates bookmark sections through native form submission", () => {
    const createBookmarkSection = vi.fn();
    act(() =>
      root.render(
        <AddBookmarkSectionControl
          bookmarkSectionName="Morning commute"
          onSectionNameUpdate={vi.fn()}
          createBookmarkSection={createBookmarkSection}
        />,
      ),
    );

    const submit = container.querySelector("button");
    expect(submit.type).toBe("submit");
    act(() =>
      container
        .querySelector("form")
        .dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        ),
    );
    expect(createBookmarkSection).toHaveBeenCalledTimes(1);
  });

  it("labels the new collection field with visible text, not a placeholder", () => {
    act(() =>
      root.render(
        <AddBookmarkSectionControl
          bookmarkSectionName=""
          onSectionNameUpdate={vi.fn()}
          createBookmarkSection={vi.fn()}
        />,
      ),
    );

    const input = container.querySelector("input");
    expect(Array.from(input.labels, (label) => label.textContent)).toEqual([
      "New collection name",
    ]);
    expect(input.hasAttribute("placeholder")).toBe(false);
  });

  it("forwards shared multi-select removals to the existing bookmark actions", () => {
    const removeBookmarkFromSection = vi.fn();
    act(() =>
      root.render(
        <BookmarksInSectionSelectionHandler
          allBookmarks={[stop]}
          bookmarksInSection={[stop]}
          bookmarkSectionId={7}
          removeBookmarkFromSection={removeBookmarkFromSection}
          addBookmarkToBookmarkSection={vi.fn()}
          removeAllBookmarksFromSection={vi.fn()}
        />,
      ),
    );

    const remove = container.querySelector<HTMLElement>(
      '[aria-label="Remove 368: SW Broadway & Main"]',
    );
    expect(remove).not.toBeNull();
    act(() => remove.click());
    expect(removeBookmarkFromSection).toHaveBeenCalledWith(7, 368);
  });

  it("toggles native alert disclosure while preserving stop destinations", () => {
    act(() =>
      root.render(
        <MemoryRouter>
          <AllAlertsCard
            alertsData={[
              {
                id: 19,
                header_text: "Temporary stop closure",
                desc: "Use the next stop.",
                begin: 1800000000000,
                end: 1800003600000,
                system_wide_flag: false,
                info_link_url: "",
                route: [],
                location: [
                  {
                    id: 368,
                    desc: stop.desc,
                    dir: stop.dir,
                    lat: stop.lat,
                    lng: stop.lng,
                    no_service_flag: true,
                    passengerCode: "E",
                  },
                ],
              },
            ]}
          />
        </MemoryRouter>,
      ),
    );
    const details = container.querySelector("details");
    const summary = details.querySelector("summary");
    // The first alert starts open.
    expect(details.open).toBe(true);
    expect(details.textContent).toContain("Use the next stop.");
    expect(details.querySelector("a").getAttribute("href")).toBe("/stop/368");
    act(() => summary.click());
    expect(details.open).toBe(false);
    act(() => summary.click());
    expect(details.open).toBe(true);
  });

  it("marks Nearby current on deep links while preserving the Home destination", () => {
    act(() =>
      root.render(
        <ThemeProvider>
          <MemoryRouter initialEntries={["/nearby/stops/368"]}>
            <MainNavigationMenu numberOfBookmarks={0} timeOfLastLoad="" />
          </MemoryRouter>
        </ThemeProvider>,
      ),
    );
    const home = container.querySelector(
      'nav[aria-label="Primary navigation"] a[href="/"]',
    );
    const nearby = container.querySelector(
      'nav[aria-label="Primary navigation"] a[href="/nearby"]',
    );
    expect(home.getAttribute("aria-current")).toBeNull();
    expect(nearby.getAttribute("aria-current")).toBe("page");
  });

  it.each(["en", "en-XA", "en-Arab"])(
    "places the live app switcher first and localizes its label in %s",
    async (language) => {
      await i18n.changeLanguage(language);
      try {
        act(() =>
          root.render(
            <ThemeProvider>
              <FeatureFlagsProvider>
                <AppFooter />
              </FeatureFlagsProvider>
            </ThemeProvider>,
          ),
        );
        const links = container.querySelector(".transit-footer-links");
        const switcher = links.querySelector("wm-app-switcher");
        expect(links.firstElementChild).toBe(switcher);
        expect(switcher.getAttribute("label")).toBe(i18n.t("footer.apps"));
        expect(switcher.hasAttribute("built-in-only")).toBe(false);
      } finally {
        await i18n.changeLanguage("en");
      }
    },
  );

  it("keeps the saved theme control in the footer and restores it on remount", () => {
    const render = () =>
      act(() =>
        root.render(
          <ThemeProvider>
            <MemoryRouter>
              <MainNavigationMenu numberOfBookmarks={0} timeOfLastLoad="" />
              <FeatureFlagsProvider>
                <AppFooter />
              </FeatureFlagsProvider>
            </MemoryRouter>
          </ThemeProvider>,
        ),
      );
    render();
    expect(container.querySelector("footer select")).toBeNull();
    expect(
      container.querySelectorAll(".transit-time-settings select"),
    ).toHaveLength(2);
    const button = container.querySelector<HTMLButtonElement>(
      "footer .transit-footer-theme button",
    );
    expect(button.textContent).toBe("Use Dark theme");
    expect(button.querySelector("svg").getAttribute("aria-hidden")).toBe(
      "true",
    );

    act(() => button.click());
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(button.textContent).toBe("Use Light theme");

    act(() => root.unmount());
    root = createRoot(container);
    render();
    expect(container.querySelector("footer button").textContent).toBe(
      "Use Light theme",
    );
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    act(() =>
      container.querySelector<HTMLButtonElement>("footer button").click(),
    );
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(container.querySelector("footer button").textContent).toBe(
      "Use Dark theme",
    );
  });

  it("opens feature flags from the footer, shares changes immediately and resets flags on reload", () => {
    const render = () =>
      act(() =>
        root.render(
          <ThemeProvider>
            <FeatureFlagsProvider>
              <FeatureFlagState />
              <AppFooter />
            </FeatureFlagsProvider>
          </ThemeProvider>,
        ),
      );
    render();
    const storedPreferences = JSON.stringify({ ...localStorage });
    const trigger = container.querySelector<HTMLButtonElement>(
      '[aria-haspopup="dialog"]',
    );
    expect(document.querySelector("dialog")).toBeNull();
    expect(
      container.querySelector("output").getAttribute("data-walking-enabled"),
    ).toBe("false");
    act(() => trigger.click());
    let dialog = document.querySelector("dialog");
    expect(dialog.textContent).toContain("Feature flags");
    const walkingDescription = dialog.querySelector(
      "#feature-walking-description",
    ).textContent;
    expect(walkingDescription).toContain(
      "current location and stop coordinates",
    );
    expect(walkingDescription).toContain(
      "endpoints of trip-planner walking legs",
    );
    expect(walkingDescription).toContain("to Mapbox");
    expect(
      dialog.querySelector<HTMLInputElement>("#feature-walking-estimates")
        .checked,
    ).toBe(false);
    act(() =>
      dialog
        .querySelector<HTMLInputElement>("#feature-walking-estimates")
        .click(),
    );
    expect(
      container.querySelector("output").getAttribute("data-walking-enabled"),
    ).toBe("true");
    expect(JSON.stringify({ ...localStorage })).toBe(storedPreferences);
    act(() => dialog.querySelector("button").click());
    expect(document.querySelector("dialog")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    act(() => trigger.click());
    dialog = document.querySelector("dialog");
    expect(
      dialog.querySelector<HTMLInputElement>("#feature-walking-estimates")
        .checked,
    ).toBe(true);
    act(() =>
      dialog
        .querySelector<HTMLInputElement>("#feature-walking-estimates")
        .click(),
    );
    expect(
      container.querySelector("output").getAttribute("data-walking-enabled"),
    ).toBe("false");
    act(() =>
      dialog.dispatchEvent(
        new Event("cancel", { bubbles: true, cancelable: true }),
      ),
    );
    expect(document.querySelector("dialog")).toBeNull();
    act(() => trigger.click());
    act(() =>
      document
        .querySelector<HTMLInputElement>("dialog #feature-walking-estimates")
        .click(),
    );
    act(() => root.render(null));
    render();
    expect(
      container.querySelector("output").getAttribute("data-walking-enabled"),
    ).toBe("false");
  });

  it.each([
    ["en", true],
    ["en-XA", false],
    ["en-Arab", false],
  ])(
    "links the footer to the English accessibility statement in %s",
    async (language, english) => {
      await i18n.changeLanguage(language);
      try {
        act(() =>
          root.render(
            <ThemeProvider>
              <FeatureFlagsProvider>
                <AppFooter />
              </FeatureFlagsProvider>
            </ThemeProvider>,
          ),
        );
        const link = container.querySelector<HTMLAnchorElement>(
          'footer a[href="https://github.com/wintermuted/overworld/blob/master/docs/accessibility.md"]',
        );
        expect(link.hreflang).toBe("en");
        expect(link.textContent).toBe(i18n.t("footer.accessibility"));
        expect(link.textContent === "Accessibility").toBe(english);
      } finally {
        await i18n.changeLanguage("en");
      }
    },
  );

  it("toggles from the resolved system theme rather than the system preference", () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = (media) => ({ ...matchMedia(media), matches: true });
    act(() =>
      root.render(
        <ThemeProvider>
          <FeatureFlagsProvider>
            <AppFooter />
          </FeatureFlagsProvider>
        </ThemeProvider>,
      ),
    );
    const button = container.querySelector<HTMLButtonElement>("footer button");
    expect(button.textContent).toBe("Use Light theme");
    act(() => button.click());
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(button.textContent).toBe("Use Dark theme");
  });
});
