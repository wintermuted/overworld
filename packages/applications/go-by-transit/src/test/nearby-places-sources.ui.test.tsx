import { vi } from "vitest";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import {
  DEFAULT_PLACE_FILTERS,
  emptyPlaceSources,
  filterPlaces,
  parsePlaceSnapshot,
  placeCategoryForId,
  PLACE_CATEGORIES,
  searchPlaces,
  usePlaceCatalog,
  type InterestPlace,
  type PlaceCategory,
} from "@overworld/places/catalog";
import { Popup } from "mapbox-gl";
import NearbyPlaces from "../view/nearby/components/NearbyPlaces";
import { DEFAULT_LINE_OVERLAYS } from "@overworld/places/lineOverlays";
import {
  culturalPlaces,
  outingPlaces,
  overlaySnapshot,
  park,
  pod,
  snapshot,
} from "./nearbyPlacesFixtures";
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

describe("Places category data and source recovery", () => {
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

  it("validates category data, rejects duplicates, invalid coordinates and unsafe URLs", () => {
    expect(parsePlaceSnapshot(snapshot, "park").places).toEqual([park]);
    expect(() =>
      parsePlaceSnapshot({ ...snapshot, places: [park, park] }, "park"),
    ).toThrow();
    expect(() =>
      parsePlaceSnapshot(
        { ...snapshot, places: [{ ...park, coordinates: [45.52, -122.67] }] },
        "park",
      ),
    ).toThrow();
    expect(() =>
      parsePlaceSnapshot(
        { ...snapshot, places: [{ ...park, website: "javascript:alert(1)" }] },
        "park",
      ),
    ).toThrow();
  });

  it("distinguishes cultural identities from existing food-pod IDs and rejects invalid category-qualified identities", () => {
    for (const place of culturalPlaces) {
      expect(placeCategoryForId(place.id)).toBe(place.category);
      expect(
        parsePlaceSnapshot(
          { ...snapshot, category: place.category, places: [place] },
          place.category,
        ).places,
      ).toEqual([place]);
      expect(filterPlaces([place], DEFAULT_PLACE_FILTERS)).toEqual([place]);
    }
    expect(placeCategoryForId("osm:node:1")).toBe("food-cart-pod");
    for (const id of [
      "osm:museum:node:0",
      "osm:museum:node:9007199254740992",
      "osm:unknown:node:1",
      "osm:museum:building:1",
    ]) {
      expect(placeCategoryForId(id)).toBeUndefined();
    }
    expect(() =>
      parsePlaceSnapshot(
        {
          ...snapshot,
          category: "museum",
          places: [{ ...culturalPlaces[0], id: "osm:art-gallery:node:1" }],
        },
        "museum",
      ),
    ).toThrow();
  });

  it("finds unnamed places and source-listed types by the English words shown for them", () => {
    const unnamed = (
      category: PlaceCategory,
      element: string,
      siteType?: string,
    ): InterestPlace => ({
      id: `osm:${category}:${element}`,
      category,
      coordinates: pod.coordinates,
      arrival: "approximate",
      sourceUrl: pod.sourceUrl,
      ...(siteType ? { siteType } : {}),
    });
    const playground = unnamed("playground", "way:1");
    const court = unnamed("sports-court", "way:2", "tennis;beachvolleyball");
    const art = unnamed("public-art", "node:10299693088", "street_art");
    const cafe = unnamed("cafe", "node:3");
    const places = [playground, court, art, cafe];
    const filter = (search: string) =>
      filterPlaces(places, { ...DEFAULT_PLACE_FILTERS, cafe: true, search });
    expect(filter("playground")).toEqual([playground]);
    expect(filter("tennis court")).toEqual([court]);
    expect(filter("street art")).toEqual([art]);
    expect(filter("OSM node 10299693088")).toEqual([art]);
    expect(filter("cafe")).toEqual([cafe]);
    expect(searchPlaces(places, "osm 10299693088")).toEqual([art]);
    expect(searchPlaces(places, "beachvolleyball court")).toEqual([court]);
  });

  it("validates and searches every outing category while leaving cafes and bakeries opt-in", () => {
    for (const place of outingPlaces) {
      expect(placeCategoryForId(place.id)).toBe(place.category);
      expect(
        parsePlaceSnapshot(
          { ...snapshot, category: place.category, places: [place] },
          place.category,
        ).places,
      ).toEqual([place]);
      expect(
        filterPlaces([place], {
          ...DEFAULT_PLACE_FILTERS,
          [place.category]: true,
          search: "source type",
        }),
      ).toEqual([place]);
    }
    expect(
      filterPlaces(outingPlaces, DEFAULT_PLACE_FILTERS).map(
        (place) => place.category,
      ),
    ).not.toEqual(expect.arrayContaining(["cafe", "bakery"]));
    expect(DEFAULT_PLACE_FILTERS.cafe).toBe(false);
    expect(DEFAULT_PLACE_FILTERS.bakery).toBe(false);
    expect(() =>
      parsePlaceSnapshot(
        { ...snapshot, places: [{ ...park, siteType: "mural" }] },
        "park",
      ),
    ).toThrow();
    expect(() =>
      parsePlaceSnapshot(
        {
          ...snapshot,
          category: "viewpoint",
          places: [{ ...outingPlaces[0], siteType: 123 }],
        },
        "viewpoint",
      ),
    ).toThrow();
  });

  it("retries only the requested failed place source and retains its last snapshot on a subsequent failure", async () => {
    const originalFetch = global.fetch;
    const fetch = vi.fn().mockRejectedValue(new Error("Unavailable source"));
    global.fetch = fetch;
    let catalog: ReturnType<typeof usePlaceCatalog>;
    function Harness() {
      catalog = usePlaceCatalog(true);
      return null;
    }
    try {
      await act(async () => root.render(<Harness />));
      expect(fetch).toHaveBeenCalledTimes(PLACE_CATEGORIES.length);
      expect(catalog.sources.playground.error).toBe(true);
      const place = outingPlaces.find(
        (place) => place.category === "playground",
      );
      const loaded = { ...snapshot, category: place.category, places: [place] };
      fetch.mockResolvedValueOnce({ ok: true, json: async () => loaded });
      await act(async () => catalog.retry("playground"));
      expect(fetch).toHaveBeenCalledTimes(PLACE_CATEGORIES.length + 1);
      expect(fetch).toHaveBeenLastCalledWith(
        expect.stringContaining("/data/places/playgrounds.json"),
        expect.objectContaining({ cache: "reload" }),
      );
      expect(catalog.sources.playground.snapshot.places).toEqual([place]);
      expect(catalog.sources.cafe.error).toBe(true);
      await act(async () => catalog.retry("playground"));
      expect(catalog.sources.playground.error).toBe(true);
      expect(catalog.sources.playground.snapshot.places).toEqual([place]);
      expect(fetch).toHaveBeenCalledTimes(PLACE_CATEGORIES.length + 2);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("keeps source errors beside collapsed sections, groups and category rows with exact-message tooltips and isolated retries", async () => {
    const retry = vi.fn(),
      onFilters = vi.fn();
    const sources = {
      ...emptyPlaceSources(),
      cafe: { loading: false, error: true },
    };
    await act(async () =>
      root.render(
        <MemoryRouter>
          <NearbyPlaces
            sources={sources}
            filters={DEFAULT_PLACE_FILTERS}
            onFilters={onFilters}
            visiblePlaces={[]}
            onSelect={vi.fn()}
            onRetry={retry}
            mapReady
            mapError={false}
          />
        </MemoryRouter>,
      ),
    );
    const section = container.querySelector<HTMLDetailsElement>("details");
    const summaryRetry = section.querySelector<HTMLButtonElement>(
      'summary button[aria-label="Retry Place categories"]',
    );
    await act(async () => summaryRetry.click());
    expect(retry).toHaveBeenLastCalledWith("cafe");
    expect(section.open).toBe(false);
    await act(async () => {
      section.open = true;
      section.dispatchEvent(new Event("toggle"));
    });
    const group = [
      ...container.querySelectorAll(".transit-places-category-group"),
    ].find((el) => el.querySelector("legend").textContent === "Food & markets");
    const groupRetry = group.querySelector<HTMLButtonElement>(
      'button[aria-label="Retry Food & markets"]',
    );
    await act(async () => groupRetry.click());
    expect(
      group
        .querySelector("button[aria-expanded]")
        .getAttribute("aria-expanded"),
    ).toBe("false");
    await act(async () =>
      group.querySelector<HTMLButtonElement>("button[aria-expanded]").click(),
    );
    const row = group
      .querySelector(".transit-places-category--cafe")
      .closest(".transit-places-layer-row");
    const error = row.querySelector<HTMLButtonElement>(
      'button[aria-label="Cafés error"]',
    );
    await act(async () => error.focus());
    expect(document.querySelector('[role="tooltip"]').textContent).toBe(
      "Cafés could not be loaded. Other available places remain usable.",
    );
    expect(error.closest("label")).toBeNull();
    await act(async () =>
      row
        .querySelector<HTMLButtonElement>('button[aria-label="Retry Cafés"]')
        .click(),
    );
    expect(retry).toHaveBeenCalledTimes(3);
    expect(onFilters).not.toHaveBeenCalled();
    expect(container.querySelector(".transit-places-message")).toBeNull();
  });

  it("shows a layer's retained-snapshot or drawing failure only at its row and exposes a real marker retry", async () => {
    const retry = vi.fn(),
      retryMap = vi.fn();
    const sources = {
      "park-trails": {
        loading: false,
        error: true,
        snapshot: overlaySnapshot("park-trails"),
        retry: vi.fn(),
      },
      "bicycle-network": { loading: false, error: false, retry: vi.fn() },
      "recommended-bike-routes": {
        loading: false,
        error: false,
        retry: vi.fn(),
      },
    };
    await act(async () =>
      root.render(
        <MemoryRouter>
          <NearbyPlaces
            sources={emptyPlaceSources()}
            filters={DEFAULT_PLACE_FILTERS}
            onFilters={vi.fn()}
            visiblePlaces={[]}
            onSelect={vi.fn()}
            onRetry={vi.fn()}
            mapReady
            mapError
            onRetryMap={retryMap}
            neighborhoods={{
              shown: false,
              onShown: vi.fn(),
              polygonsShown: false,
              onPolygonsShown: vi.fn(),
              loading: false,
              error: false,
              mapError: false,
              onRetry: vi.fn(),
            }}
            lineOverlays={{
              shown: { ...DEFAULT_LINE_OVERLAYS, "park-trails": true },
              sources,
              mapErrors: DEFAULT_LINE_OVERLAYS,
              onShown: vi.fn(),
              onRetry: retry,
            }}
          />
        </MemoryRouter>,
      ),
    );
    const markerRetry = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Retry Place categories"]',
    );
    await act(async () => markerRetry.click());
    expect(retryMap).toHaveBeenCalledTimes(1);
    const layerRetry = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Retry Map layers"]',
    );
    await act(async () => layerRetry.click());
    expect(retry).toHaveBeenCalledWith("park-trails");
    const row = container
      .querySelector('button[aria-label="Park trails error"]')
      .closest(".transit-places-layer-row");
    await act(async () =>
      row
        .querySelector<HTMLButtonElement>(
          'button[aria-label="Park trails error"]',
        )
        .focus(),
    );
    expect(document.querySelector('[role="tooltip"]').textContent).toBe(
      "Park trails could not be loaded. Other map layers and places remain usable. The previously loaded snapshot is still shown.",
    );
    expect(container.querySelector(".transit-places-message")).toBeNull();
  });
});
