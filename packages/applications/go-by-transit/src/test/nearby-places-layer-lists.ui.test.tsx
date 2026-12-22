import { vi } from "vitest";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import {
  DEFAULT_PLACE_FILTERS,
  emptyPlaceSources,
} from "@overworld/places/catalog";
import {
  DEFAULT_LINE_OVERLAYS,
  type LineOverlaySnapshot,
} from "@overworld/places/lineOverlays";
import {
  DEFAULT_CONTEXT_OVERLAYS,
  type ContextSnapshot,
  type MapBounds,
} from "@overworld/places/contextOverlays";
import NearbyPlaces from "../view/nearby/components/NearbyPlaces";
import {
  neighborhoodSnapshot,
  overlaySnapshot,
  park,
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

// A small area inside the fixture neighborhood, crossed by the routes below.
const area: MapBounds = [-122.69, 45.51, -122.68, 45.52];

const routes: LineOverlaySnapshot = {
  ...overlaySnapshot("recommended-bike-routes"),
  features: [
    ["SW Zeta St", "standard", -122.685],
    ["SW Alpha Ave", "caution", -122.684],
    ["N Faraway Rd", "standard", -122.62],
  ].map(([name, kind, lng], index) => ({
    type: "Feature",
    id: `portland:recommended-bike-routes:${index + 1}`,
    properties: {
      name: name as string,
      kind: kind as "standard" | "caution",
      detail: "BL",
    },
    geometry: {
      type: "LineString",
      coordinates: [
        [lng as number, 45.505],
        [lng as number, 45.525],
      ],
    },
  })),
};

const deficiencies: ContextSnapshot = {
  type: "FeatureCollection",
  category: "crossing-deficiencies",
  features: [
    ["SW 5TH AVE / SW MORRISON ST", -122.686],
    ["SW 5TH AVE / SW MORRISON ST", -122.6861],
    ["SW 4TH AVE / SW ALDER ST", -122.6855],
    ["N MARINE DR / MIDBLOCK", -122.62],
  ].map(([name, lng], index) => ({
    type: "Feature",
    id: `portland:crossing-deficiencies:${index + 1}`,
    properties: {
      name: name as string,
      detail: "Planning deficiency; not a live closure.",
    },
    geometry: { type: "Point", coordinates: [lng as number, 45.515] },
  })),
};

const contextState = (snapshot?: ContextSnapshot) => ({
  snapshot,
  loading: false,
  error: false,
  zoomRequired: false,
  retry: vi.fn(),
});

describe("Places map layer lists", () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("lists the features of each shown layer in the map area, and says which layers are visual only", async () => {
    act(() =>
      root.render(
        <MemoryRouter>
          <NearbyPlaces
            sources={emptyPlaceSources()}
            filters={DEFAULT_PLACE_FILTERS}
            onFilters={vi.fn()}
            visiblePlaces={[park]}
            onSelect={vi.fn()}
            onRetry={vi.fn()}
            mapReady
            mapBounds={area}
            mapError={false}
            neighborhoods={{
              snapshot: neighborhoodSnapshot,
              shown: true,
              onShown: vi.fn(),
              polygonsShown: false,
              onPolygonsShown: vi.fn(),
              loading: false,
              error: false,
              mapError: false,
              onRetry: vi.fn(),
            }}
            lineOverlays={{
              shown: {
                ...DEFAULT_LINE_OVERLAYS,
                "recommended-bike-routes": true,
              },
              sources: {
                "park-trails": { loading: false, error: false, retry: vi.fn() },
                "bicycle-network": {
                  loading: false,
                  error: false,
                  retry: vi.fn(),
                },
                "recommended-bike-routes": {
                  snapshot: routes,
                  loading: false,
                  error: false,
                  retry: vi.fn(),
                },
              },
              mapErrors: DEFAULT_LINE_OVERLAYS,
              onShown: vi.fn(),
              onRetry: vi.fn(),
            }}
            contextOverlays={{
              shown: {
                ...DEFAULT_CONTEXT_OVERLAYS,
                "street-trees": true,
                "crossing-deficiencies": true,
              },
              sources: {
                "street-trees": contextState({
                  ...deficiencies,
                  category: "street-trees",
                }),
                sidewalks: contextState(),
                crossings: contextState(),
                "crossing-deficiencies": contextState(deficiencies),
              },
              mapErrors: DEFAULT_CONTEXT_OVERLAYS,
              onShown: vi.fn(),
              onRetry: vi.fn(),
            }}
          />
        </MemoryRouter>,
      ),
    );
    const lists = Array.from(
      container.querySelectorAll<HTMLDetailsElement>(
        "details.transit-places-layer-area",
      ),
    );
    expect(
      lists.map((list) => list.querySelector("summary").textContent),
    ).toEqual([
      "Portland neighborhoods in this map area",
      "Recommended bike routes in this map area",
      "Crossing deficiencies in this map area",
    ]);
    await act(async () =>
      lists.forEach((list) => {
        list.open = true;
        list.dispatchEvent(new Event("toggle"));
      }),
    );
    const items = (list: HTMLDetailsElement) =>
      Array.from(list.querySelectorAll("li"), (item) =>
        Array.from(item.children, (part) => part.textContent),
      );
    expect(items(lists[0])).toEqual([["Example"]]);
    expect(items(lists[1])).toEqual([
      ["SW Alpha Ave", "Difficult, higher-traffic or unclassified connection"],
      ["SW Zeta St"],
    ]);
    expect(items(lists[2])).toEqual([
      ["SW 4TH AVE / SW ALDER ST"],
      ["SW 5TH AVE / SW MORRISON ST", "2 points on the map"],
    ]);
    // Every deficiency has the same detail, so it's shown once.
    expect(lists[2].querySelector(":scope > p").textContent).toBe(
      "Planning deficiency; not a live closure.",
    );
    expect(lists[1].querySelector("li span").getAttribute("translate")).toBe(
      "no",
    );

    const help = container.querySelector<HTMLButtonElement>(
      'button[aria-label="About street trees"]',
    );
    act(() => help.focus());
    expect(document.querySelector('[role="tooltip"]').textContent).toContain(
      "Visual context only, not listed",
    );
  });
});
