import { vi } from "vitest";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import {
  DEFAULT_PLACE_FILTERS,
  emptyPlaceSources,
  filterPlaces,
  InterestPlace,
  PLACE_CATEGORIES,
} from "@overworld/places/catalog";
import { Popup } from "mapbox-gl";
import NearbyPlaces from "../view/nearby/components/NearbyPlaces";
import PlacesHelp from "../view/nearby/components/PlacesHelp";
import { park, snapshot } from "./nearbyPlacesFixtures";
vi.mock("../view/nearby/util/mapbox/placeIcons", async () => ({
  ...(await vi.importActual<
    typeof import("../view/nearby/util/mapbox/placeIcons")
  >("../view/nearby/util/mapbox/placeIcons")),
  createPlaceIconImage: vi.fn(() => ({
    width: 48,
    height: 48,
    data: new Uint8Array(48 * 48 * 4),
  })),
}));
vi.mock("mapbox-gl", () => ({ Popup: vi.fn() }));

describe("Places controls and categories", () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    vi.mocked(Popup).mockImplementation(function () {
      return {
        setLngLat: vi.fn().mockReturnThis(),
        setDOMContent: vi.fn().mockReturnThis(),
        addTo: vi.fn().mockReturnThis(),
        remove: vi.fn(),
      } as never;
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("positions Places help over the map, adapting from beside the sidebar to the stacked mobile map", () => {
    let mobile = false;
    const bounds = (
      x: number,
      y: number,
      width: number,
      height: number,
    ): DOMRect => ({
      x,
      y,
      width,
      height,
      left: x,
      top: y,
      right: x + width,
      bottom: y + height,
      toJSON: () => ({ x, y, width, height }),
    });
    const measure = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function () {
        if (this.classList.contains("transit-nearby-map-stage")) {
          return mobile ? bounds(0, 350, 390, 240) : bounds(288, 54, 700, 700);
        }
        if (this.getAttribute("role") === "tooltip")
          return bounds(0, 0, 320, 100);
        return mobile ? bounds(327, 200, 34, 24) : bounds(225, 200, 34, 24);
      });
    try {
      act(() =>
        root.render(
          <div className="transit-nearby-layout">
            <PlacesHelp
              label="park trails"
              text="Trail access is not verified."
            />
            <div className="transit-nearby-map-stage" />
          </div>,
        ),
      );
      const button = container.querySelector("button");
      act(() => button.focus());
      const tooltip = document.querySelector<HTMLElement>('[role="tooltip"]');
      expect(tooltip.style.left).toBe("296px");
      expect(tooltip.style.top).toBe("200px");
      mobile = true;
      act(() => window.dispatchEvent(new Event("resize")));
      expect(tooltip.style.left).toBe("41px");
      expect(tooltip.style.top).toBe("358px");
      act(() =>
        document.body.dispatchEvent(
          new Event("pointerdown", { bubbles: true }),
        ),
      );
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
    } finally {
      measure.mockRestore();
    }
  });

  it("collapses controls independently without changing filters and retains disclosure state through details", async () => {
    function Harness() {
      const [filters, setFilters] = React.useState(DEFAULT_PLACE_FILTERS);
      const [selected, setSelected] = React.useState<InterestPlace>();
      return (
        <MemoryRouter>
          <button onClick={() => setSelected(selected ? undefined : park)}>
            Toggle detail
          </button>
          <NearbyPlaces
            sources={{
              ...emptyPlaceSources(),
              park: { snapshot, loading: false, error: false },
            }}
            filters={filters}
            onFilters={setFilters}
            visiblePlaces={[park]}
            selected={selected}
            onSelect={vi.fn()}
            onRetry={vi.fn()}
            mapReady
            mapError={false}
            discovery={<button>Discovery action</button>}
            neighborhoods={{
              shown: true,
              onShown: vi.fn(),
              polygonsShown: false,
              onPolygonsShown: vi.fn(),
              loading: false,
              error: true,
              mapError: false,
              onRetry: vi.fn(),
            }}
          />
        </MemoryRouter>
      );
    }
    await act(async () => root.render(<Harness />));
    const disclosures = () => [
      ...container.querySelectorAll<HTMLDetailsElement>(
        ".transit-places-section",
      ),
    ];
    expect(
      disclosures().map(
        (section) => section.querySelector("summary").firstChild.textContent,
      ),
    ).toEqual(["Discovery tools", "Place categories", "Map layers"]);
    expect(disclosures().every((section) => !section.open)).toBe(true);
    expect(
      container.querySelector('input[type="search"]').closest("details"),
    ).toBeNull();
    expect(
      container.querySelector(".transit-places-list").closest("details"),
    ).toBeNull();
    expect(
      container.querySelector('[role="alert"]').closest("summary").textContent,
    ).toContain("Map layers");
    expect(container.querySelector(".transit-places-message")).toBeNull();
    await act(async () => {
      disclosures()[1].open = true;
      disclosures()[1].dispatchEvent(new Event("toggle"));
    });
    await act(async () =>
      container
        .querySelector<HTMLInputElement>(".transit-places-category--park input")
        .click(),
    );
    await act(async () =>
      container
        .querySelector<HTMLButtonElement>(".transit-places-group-toggle")
        .click(),
    );
    expect(disclosures().map((section) => section.open)).toEqual([
      false,
      true,
      false,
    ]);
    await act(async () => {
      disclosures()[1].open = false;
      disclosures()[1].dispatchEvent(new Event("toggle"));
      disclosures()[2].open = true;
      disclosures()[2].dispatchEvent(new Event("toggle"));
    });
    expect(
      container.querySelector<HTMLInputElement>(
        ".transit-places-category--park input",
      ).checked,
    ).toBe(false);
    const detail = () => container.querySelector<HTMLButtonElement>("button");
    await act(async () => detail().click());
    expect(disclosures()).toHaveLength(0);
    await act(async () => detail().click());
    expect(disclosures().map((section) => section.open)).toEqual([
      false,
      false,
      true,
    ]);
    expect(
      container
        .querySelector(".transit-places-group-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("true");
    expect(
      container.querySelector<HTMLInputElement>(
        ".transit-places-category--park input",
      ).checked,
    ).toBe(false);
    expect(
      container.querySelector<HTMLInputElement>(
        ".transit-places-map-layers input",
      ).checked,
    ).toBe(true);
  });

  it("deduplicates equivalent named park/art destinations without hiding separate assets, disabled-source alternatives or saved records", () => {
    const reserve: InterestPlace = {
      ...park,
      id: "osm:nature-reserve:way:2",
      category: "nature-reserve",
    };
    const artwork: InterestPlace = {
      ...park,
      id: "portland:park-artwork:3",
      category: "park-artwork",
      name: "Example Sculpture",
    };
    const osmArt: InterestPlace = {
      ...artwork,
      id: "osm:public-art:node:4",
      category: "public-art",
    };
    const otherArt: InterestPlace = {
      ...osmArt,
      id: "osm:public-art:node:5",
      name: "Separate mural",
    };
    const farReserve: InterestPlace = {
      ...reserve,
      id: "osm:nature-reserve:way:6",
      coordinates: [-122.6, 45.52],
    };
    expect(
      filterPlaces(
        [park, reserve, artwork, osmArt, otherArt, farReserve],
        DEFAULT_PLACE_FILTERS,
      ),
    ).toEqual([park, artwork, otherArt, farReserve]);
    expect(
      filterPlaces([park, reserve], { ...DEFAULT_PLACE_FILTERS, park: false }),
    ).toEqual([reserve]);
    expect(
      filterPlaces([artwork, osmArt], {
        ...DEFAULT_PLACE_FILTERS,
        "park-artwork": false,
      }),
    ).toEqual([osmArt]);
    expect(filterPlaces([park, reserve], DEFAULT_PLACE_FILTERS, false)).toEqual(
      [park, reserve],
    );
  });

  it("bulk toggles nested category groups and derives mixed state from children and external filters", () => {
    let updateFilters: React.Dispatch<
      React.SetStateAction<typeof DEFAULT_PLACE_FILTERS>
    >;
    let currentFilters = { ...DEFAULT_PLACE_FILTERS, search: "garden" };
    function Harness() {
      const [filters, setFilters] = React.useState(currentFilters);
      updateFilters = setFilters;
      currentFilters = filters;
      return (
        <MemoryRouter>
          <NearbyPlaces
            sources={emptyPlaceSources()}
            filters={filters}
            onFilters={setFilters}
            visiblePlaces={[]}
            onSelect={vi.fn()}
            onRetry={vi.fn()}
            mapReady
            mapError={false}
          />
        </MemoryRouter>
      );
    }
    act(() => root.render(<Harness />));
    const groups = [
      ...container.querySelectorAll<HTMLFieldSetElement>(
        ".transit-places-category-group",
      ),
    ];
    expect(
      groups.map((group) => group.querySelector("legend").textContent),
    ).toEqual([
      "Parks & nature",
      "Food & markets",
      "Community & resources",
      "Arts & culture",
      "Play & recreation",
      "Trip amenities",
    ]);
    const childCategories = [
      ...container.querySelectorAll(".transit-places-group-children label"),
    ].map((label) =>
      PLACE_CATEGORIES.find((category) =>
        label.classList.contains(`transit-places-category--${category}`),
      ),
    );
    expect([...childCategories].sort()).toEqual([...PLACE_CATEGORIES].sort());
    for (const group of groups) {
      const toggle = group.querySelector<HTMLInputElement>(
        ".transit-places-group-header input",
      );
      const disclosure = group.querySelector<HTMLButtonElement>(
        ".transit-places-group-toggle",
      );
      const childRegion = group.querySelector<HTMLDivElement>(
        ".transit-places-group-children",
      );
      expect(disclosure.getAttribute("aria-expanded")).toBe("false");
      expect(disclosure.getAttribute("aria-controls")).toBe(childRegion.id);
      expect(childRegion.hidden).toBe(true);
      const children = [
        ...group.querySelectorAll<HTMLInputElement>(
          ".transit-places-group-children input",
        ),
      ];
      const before = currentFilters;
      const expected = { ...before };
      for (const category of PLACE_CATEGORIES) {
        if (group.querySelector(`.transit-places-category--${category}`))
          expected[category] = true;
      }
      if (toggle.checked) act(() => toggle.click());
      act(() => toggle.click());
      expect(currentFilters).toEqual(expected);
      expect(childRegion.hidden).toBe(true);
      const beforeExpansion = currentFilters;
      act(() => disclosure.click());
      expect(currentFilters).toEqual(beforeExpansion);
      expect(disclosure.getAttribute("aria-expanded")).toBe("true");
      expect(childRegion.hidden).toBe(false);
      expect(children.every((input) => input.checked)).toBe(true);
      expect(toggle.indeterminate).toBe(false);
      act(() => children[0].click());
      expect(toggle.checked).toBe(false);
      expect(toggle.indeterminate).toBe(true);
      act(() => toggle.click());
      expect(children.every((input) => input.checked)).toBe(true);
      act(() => toggle.click());
      expect(children.every((input) => !input.checked)).toBe(true);
      expect(toggle.checked).toBe(false);
      expect(toggle.indeterminate).toBe(false);
      act(() => disclosure.click());
      expect(childRegion.hidden).toBe(true);
      expect(currentFilters.search).toBe("garden");
    }
    act(() => updateFilters({ ...DEFAULT_PLACE_FILTERS, search: "garden" }));
    const amenitiesToggle = groups
      .find(
        (group) =>
          group.querySelector("legend").textContent === "Trip amenities",
      )
      .querySelector<HTMLInputElement>(".transit-places-group-header input");
    expect(amenitiesToggle.checked).toBe(false);
    expect(amenitiesToggle.indeterminate).toBe(true);
    expect(currentFilters.search).toBe("garden");
  });
});
