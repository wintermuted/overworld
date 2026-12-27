import { vi } from "vitest";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import {
  DEFAULT_PLACE_FILTERS,
  emptyPlaceSources,
  filterPlaces,
  InterestPlace,
  parsePlaceSnapshot,
  placeCategoryForId,
  PLACE_CATEGORIES,
  placeDetailLink,
  placeInBounds,
  placePlannerLink,
} from "@overworld/places/catalog";
import { Popup } from "mapbox-gl";
import NearbyPlaces from "../view/nearby/components/NearbyPlaces";
import { placeFeatures } from "../view/nearby/components/NearbyPlacesMap";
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

import {
  park,
  pod,
  garden,
  market,
  restroom,
  tree,
  everydayPlaces,
  snapshot,
} from "./nearbyPlacesFixtures";

describe("Places metadata, results, details and clustered markers", () => {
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

  it("filters before clustering, using viewport bounds only for individual sidebar results", () => {
    const filtered = filterPlaces([park, pod], {
      ...DEFAULT_PLACE_FILTERS,
      park: false,
      search: "food",
    });
    expect(filtered).toEqual([pod]);
    expect(placeFeatures(filtered, "park").features).toHaveLength(0);
    expect(placeFeatures(filtered, "food-cart-pod").features).toHaveLength(1);
    expect(placeInBounds(pod, [-122.675, 45.51, -122.66, 45.525])).toBe(false);
    expect(placeInBounds(park, [-122.675, 45.51, -122.66, 45.525])).toBe(true);
    const params = new URLSearchParams(
      placePlannerLink(park, [undefined, undefined]).split("?")[1],
    );
    expect(params.has("fromCoord")).toBe(false);
    expect(params.get("toCoord")).toBe("-122.67,45.52");
    expect(params.get("confirmPlace")).toBe("1");
    expect(placeCategoryForId("metro:library:central-library")).toBe("library");
    expect(placeCategoryForId("metro:community-center:13")).toBe(
      "community-center",
    );
    const library: InterestPlace = {
      ...park,
      id: "metro:library:central-library",
      name: "Central Library",
      category: "library",
    };
    const center: InterestPlace = {
      ...park,
      id: "metro:community-center:13",
      name: "Community Center",
      category: "community-center",
    };
    expect(
      filterPlaces([library, center], {
        ...DEFAULT_PLACE_FILTERS,
        "community-center": false,
      }),
    ).toEqual([library]);
    expect(
      filterPlaces([library, center], {
        ...DEFAULT_PLACE_FILTERS,
        search: "center",
      }),
    ).toEqual([center]);
    const accented: InterestPlace = { ...library, name: "Bibliothèque Café" };
    for (const search of ["bibliotheque cafe", "BIBLIOTHÈQUE"])
      expect(
        filterPlaces([accented, center], { ...DEFAULT_PLACE_FILTERS, search }),
      ).toEqual([accented]);
  });

  it("classifies new destinations, validates schedule metadata and removes only duplicate garden-specific parks", () => {
    for (const place of [garden, market, restroom, tree, ...everydayPlaces]) {
      expect(placeCategoryForId(place.id)).toBe(place.category);
      expect(
        parsePlaceSnapshot(
          { ...snapshot, category: place.category, places: [place] },
          place.category,
        ).places,
      ).toEqual([place]);
      expect(
        placeFeatures(
          [garden, market, restroom, tree, ...everydayPlaces],
          place.category,
        ).features,
      ).toHaveLength(1);
      expect(
        filterPlaces([garden, market, restroom, tree, ...everydayPlaces], {
          ...DEFAULT_PLACE_FILTERS,
          [place.category]: false,
        }),
      ).not.toContain(place);
    }
    expect(() =>
      parsePlaceSnapshot(
        {
          ...snapshot,
          category: "farmers-market",
          places: [{ ...market, marketHours: 9 }],
        },
        "farmers-market",
      ),
    ).toThrow();
    expect(() =>
      parsePlaceSnapshot(
        {
          ...snapshot,
          category: "public-restroom",
          places: [{ ...restroom, restroomStatus: "open-now" }],
        },
        "public-restroom",
      ),
    ).toThrow();
    expect(() =>
      parsePlaceSnapshot(
        {
          ...snapshot,
          category: "heritage-tree",
          places: [{ ...tree, scientificName: 1 }],
        },
        "heritage-tree",
      ),
    ).toThrow();
    expect(() =>
      parsePlaceSnapshot(
        {
          ...snapshot,
          category: "heritage-tree",
          places: [{ ...tree, restroomAda: "yes" }],
        },
        "heritage-tree",
      ),
    ).toThrow();
    expect(
      filterPlaces([tree, park], {
        ...DEFAULT_PLACE_FILTERS,
        search: "Quercus",
      }),
    ).toEqual([tree]);
    const duplicatePark = { ...park, name: "Example Community Garden" };
    expect(
      filterPlaces([duplicatePark, garden], DEFAULT_PLACE_FILTERS),
    ).toEqual([garden]);
    expect(
      filterPlaces([duplicatePark, garden], {
        ...DEFAULT_PLACE_FILTERS,
        "community-garden": false,
      }),
    ).toEqual([]);
    expect(filterPlaces([duplicatePark], DEFAULT_PLACE_FILTERS)).toEqual([
      duplicatePark,
    ]);
    expect(filterPlaces([park, garden], DEFAULT_PLACE_FILTERS)).toEqual([
      park,
      garden,
    ]);
    expect(
      filterPlaces(
        [garden, { ...garden, id: `${garden.id.slice(0, -1)}6` }],
        DEFAULT_PLACE_FILTERS,
      ),
    ).toHaveLength(2);
  });

  it("validates category-specific everyday metadata and searches services, materials and pickup products", () => {
    const invalid = [
      { ...everydayPlaces[0], reuseServices: "Not grocery metadata" },
      { ...everydayPlaces[1], reuseItems: 7 },
      { ...everydayPlaces[2], pickupSeason: false },
      { ...everydayPlaces[3], bikeSpaces: -1 },
      { ...everydayPlaces[3], bikeCovered: "available" },
    ];
    for (const place of invalid) {
      expect(() =>
        parsePlaceSnapshot(
          { ...snapshot, category: place.category, places: [place] },
          place.category,
        ),
      ).toThrow();
    }
    expect(
      filterPlaces(everydayPlaces, {
        ...DEFAULT_PLACE_FILTERS,
        search: "tools",
      }),
    ).toEqual([everydayPlaces[1]]);
    expect(
      filterPlaces(everydayPlaces, {
        ...DEFAULT_PLACE_FILTERS,
        search: "lending",
      }),
    ).toEqual([everydayPlaces[1]]);
    expect(
      filterPlaces(everydayPlaces, {
        ...DEFAULT_PLACE_FILTERS,
        search: "vegetables",
      }),
    ).toEqual([everydayPlaces[2]]);
    expect(filterPlaces(everydayPlaces, DEFAULT_PLACE_FILTERS)).not.toContain(
      everydayPlaces[3],
    );
    expect(
      filterPlaces(everydayPlaces, {
        ...DEFAULT_PLACE_FILTERS,
        "bicycle-parking": true,
      }),
    ).toContain(everydayPlaces[3]);
  });
  it("exposes accessible individual results and route context even when one source failed", () => {
    const select = vi.fn();
    const retry = vi.fn();
    let clearSelection: () => void;
    function Harness() {
      const [selected, setSelected] = React.useState<InterestPlace>();
      clearSelection = () => setSelected(undefined);
      return (
        <MemoryRouter>
          <NearbyPlaces
            sources={{
              ...emptyPlaceSources(),
              park: { snapshot, loading: false, error: false },
              "food-cart-pod": { loading: false, error: true },
            }}
            filters={DEFAULT_PLACE_FILTERS}
            onFilters={vi.fn()}
            visiblePlaces={[park]}
            selected={selected}
            onSelect={(id, pan) => {
              select(id, pan);
              setSelected(id === park.id ? park : undefined);
            }}
            onRetry={retry}
            mapError={false}
            mapReady
          />
        </MemoryRouter>
      );
    }
    act(() => root.render(<Harness />));
    expect(container.textContent).toContain(
      "Food-cart pods could not be loaded",
    );
    expect(
      container.querySelectorAll(
        '.transit-places-group-children input[type="checkbox"]',
      ),
    ).toHaveLength(PLACE_CATEGORIES.length);
    const result = container.querySelector<HTMLAnchorElement>(
      ".transit-place-result",
    );
    expect(result.getAttribute("href")).toBe(placeDetailLink(park.id));
    act(() => result.click());
    expect(select).toHaveBeenCalledWith(park.id, true);
    const link = container.querySelector<HTMLAnchorElement>(
      'a[href*="toPlaceId"]',
    );
    expect(link.search).toContain("toPlaceId=portland%3Apark%3A1");
    expect(container.textContent).toContain("not a verified public entrance");
    act(() => clearSelection());
    act(() =>
      container
        .querySelector<HTMLButtonElement>(
          'button[aria-label="Retry Food-cart pods"]',
        )
        .click(),
    );
    expect(retry).toHaveBeenCalledWith("food-cart-pod");
    expect(container.querySelector(".transit-places-list")).not.toBeNull();
    expect(container.textContent).not.toContain("Back to places");
    act(() => clearSelection());
    expect(container.querySelector(".transit-places-list")).not.toBeNull();
    expect(document.activeElement).toBe(
      container.querySelector(".transit-place-result"),
    );
  });
});
