import { vi } from "vitest";
import { createRequire } from "node:module";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import {
  CULTURE_PLACE_CATEGORIES,
  OUTING_PLACE_CATEGORIES,
  DEFAULT_PLACE_FILTERS,
  emptyPlaceSources,
  filterPlaces,
  parsePlaceSnapshot,
  placeCategoryForId,
} from "@overworld/places/catalog";
import { Popup } from "mapbox-gl";
import NearbyPlaces from "../view/nearby/components/NearbyPlaces";
import {
  park,
  garden,
  market,
  restroom,
  tree,
  everydayPlaces,
  amenities,
  culturalPlaces,
  outingPlaces,
  snapshot,
} from "./nearbyPlacesFixtures";
const require = createRequire(import.meta.url);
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

describe("Nearby places amenities", () => {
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

  it("validates and searches amenity classifications without treating tables as fountains or flooding the default map", () => {
    for (const place of amenities) {
      expect(
        parsePlaceSnapshot(
          { ...snapshot, category: place.category, places: [place] },
          place.category,
        ).places,
      ).toEqual([place]);
      expect(placeCategoryForId(place.id)).toBe(place.category);
    }
    expect(() =>
      parsePlaceSnapshot(
        {
          ...snapshot,
          category: "drinking-fountain",
          places: [{ ...amenities[0], amenityType: "Bench" }],
        },
        "drinking-fountain",
      ),
    ).toThrow();
    expect(() =>
      parsePlaceSnapshot(
        { ...snapshot, places: [{ ...park, amenityStyle: "Unsupported" }] },
        "park",
      ),
    ).toThrow();
    expect(filterPlaces(amenities, DEFAULT_PLACE_FILTERS)).not.toContain(
      amenities[1],
    );
    expect(
      filterPlaces(amenities, { ...DEFAULT_PLACE_FILTERS, search: "dog bowl" }),
    ).toEqual([amenities[0]]);
    expect(
      filterPlaces(amenities, {
        ...DEFAULT_PLACE_FILTERS,
        "picnic-seating": true,
        search: "bench",
      }),
    ).toEqual([amenities[1]]);
  });

  it.each([
    require("../../../../../public/data/places/grocery-stores.json"),
    require("../../../../../public/data/places/reuse-repair.json"),
    require("../../../../../public/data/places/csa-pickups.json"),
    require("../../../../../public/data/places/bicycle-parking.json"),
    require("../../../../../public/data/places/drinking-fountain.json"),
    require("../../../../../public/data/places/picnic-seating.json"),
    require("../../../../../public/data/places/park-artwork.json"),
    require("../../../../../public/data/places/museums.json"),
    require("../../../../../public/data/places/art-galleries.json"),
    require("../../../../../public/data/places/theatres.json"),
    require("../../../../../public/data/places/arts-centres.json"),
    require("../../../../../public/data/places/viewpoints.json"),
    require("../../../../../public/data/places/playgrounds.json"),
    require("../../../../../public/data/places/splash-pads.json"),
    require("../../../../../public/data/places/historic-sites.json"),
    require("../../../../../public/data/places/public-art.json"),
    require("../../../../../public/data/places/sports-courts.json"),
    require("../../../../../public/data/places/skateparks.json"),
    require("../../../../../public/data/places/public-gardens.json"),
    require("../../../../../public/data/places/nature-reserves.json"),
    require("../../../../../public/data/places/cafes.json"),
    require("../../../../../public/data/places/bakeries.json"),
  ])(
    "accepts every published $category record in the actual catalog parser",
    (data) => {
      expect(parsePlaceSnapshot(data, data.category).places).toHaveLength(
        data.places.length,
      );
    },
  );

  it.each([
    garden,
    market,
    restroom,
    tree,
    ...everydayPlaces,
    ...amenities,
    ...culturalPlaces,
    ...outingPlaces,
  ])(
    "shows $category details, caveats, and an approximate named planner destination",
    (place) => {
      act(() =>
        root.render(
          <MemoryRouter>
            <NearbyPlaces
              sources={emptyPlaceSources()}
              filters={DEFAULT_PLACE_FILTERS}
              onFilters={vi.fn()}
              visiblePlaces={[place]}
              selected={place}
              onSelect={vi.fn()}
              onRetry={vi.fn()}
              mapReady
              mapError={false}
            />
          </MemoryRouter>,
        ),
      );
      expect(
        container.querySelector("#selected-place-heading").textContent,
      ).toBe(place.name);
      const params = new URLSearchParams(
        container.querySelector<HTMLAnchorElement>('a[href*="toPlaceId"]')
          .search,
      );
      expect(params.get("toPlaceId")).toBe(place.id);
      expect(params.get("confirmPlace")).toBe("1");
      if (place.category === "farmers-market") {
        expect(container.textContent).toContain("Source-listed schedule");
        expect(container.textContent).toContain("not live opening information");
        expect(container.textContent).toContain("Saturday");
        expect(container.textContent).toContain("May - October");
      } else if (place.category === "community-garden") {
        expect(container.textContent).toContain("restricted access");
      } else if (place.category === "public-restroom") {
        expect(container.textContent).toContain(
          "Listed 24/7 in the source; not verified",
        );
        expect(container.textContent).toContain("ADA designation: Unknown");
        expect(container.textContent).toContain(
          "Not live availability or a verified accessible route",
        );
      } else if (place.category === "heritage-tree") {
        expect(container.textContent).toContain("Quercus garryana");
        expect(container.textContent).toContain("Private, Front Yard");
        expect(container.textContent).toContain(
          "do not enter private property",
        );
      } else if (place.category === "grocery-store") {
        expect(container.textContent).toContain(
          "not live opening or stock information",
        );
      } else if (place.category === "reuse-repair") {
        expect(container.textContent).toContain("Lending Library");
        expect(container.textContent).toContain("Items: Tools");
        expect(container.textContent).toContain("accepted items");
      } else if (place.category === "csa-pickup") {
        expect(container.textContent).toContain("June - November");
        expect(container.textContent).toContain("vegetables");
        expect(container.textContent).toContain(
          "not a public market or a live schedule",
        );
        expect(container.textContent).toContain(
          "do not enter private property",
        );
      } else if (place.category === "bicycle-parking") {
        expect(container.textContent).toContain("Capacity: 2 spaces");
        expect(container.textContent).toContain("Covered: Yes");
        expect(container.textContent).toContain("racks, not spaces");
        expect(container.textContent).toContain(
          "does not reserve parking or select a cycling route",
        );
      } else if (place.category === "drinking-fountain") {
        expect(container.textContent).toContain("potability");
        expect(container.textContent).toContain("Dog Bowl");
      } else if (place.category === "picnic-seating") {
        expect(container.textContent).toContain("not a reservable picnic area");
      } else if (place.category === "park-artwork") {
        expect(container.textContent).toContain(
          "not a complete public-art directory",
        );
      } else if (CULTURE_PLACE_CATEGORIES.includes(place.category)) {
        expect(container.textContent).toContain("not live opening information");
        expect(container.textContent).toContain(
          "Admission, tickets, reservations, accessibility and public access are not verified",
        );
      } else if (OUTING_PLACE_CATEGORIES.includes(place.category)) {
        expect(container.textContent).toContain(
          "not live opening or availability information",
        );
        // Only these categories' source types say more than the category.
        if (
          ["sports-court", "historic-site", "public-art"].includes(
            place.category,
          )
        )
          expect(container.textContent).toContain(
            "Source-listed type: Example source type",
          );
        else expect(container.textContent).not.toContain("Source-listed type");
        if (place.category === "splash-pad")
          expect(container.textContent).toContain(
            "not a drinking-water source",
          );
      }
    },
  );
});
