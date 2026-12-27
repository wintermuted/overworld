import { vi } from "vitest";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import {
  DEFAULT_PLACE_FILTERS,
  emptyPlaceSources,
} from "@overworld/places/catalog";
import { Popup } from "mapbox-gl";
import NearbyPlaces from "../view/nearby/components/NearbyPlaces";
import NearbyNeighborhoodsMap, {
  NEIGHBORHOOD_LAYERS,
  NEIGHBORHOOD_SOURCE,
} from "../view/nearby/components/NearbyNeighborhoodsMap";
import {
  parseNeighborhoodSnapshot,
  useNeighborhoods,
} from "@overworld/places/neighborhoods";
import { neighborhoodSnapshot, park, snapshot } from "./nearbyPlacesFixtures";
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

describe("Places neighborhood layers", () => {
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

  it("validates neighborhood polygons and rejects malformed geometry or duplicate IDs", () => {
    expect(parseNeighborhoodSnapshot(neighborhoodSnapshot)).toEqual(
      neighborhoodSnapshot,
    );
    expect(() =>
      parseNeighborhoodSnapshot({
        ...neighborhoodSnapshot,
        features: [
          ...neighborhoodSnapshot.features,
          ...neighborhoodSnapshot.features,
        ],
      }),
    ).toThrow();
    expect(() =>
      parseNeighborhoodSnapshot({
        ...neighborhoodSnapshot,
        features: [
          {
            ...neighborhoodSnapshot.features[0],
            geometry: { type: "Point", coordinates: [-122.67, 45.52] },
          },
        ],
      }),
    ).toThrow();
    expect(() =>
      parseNeighborhoodSnapshot({
        ...neighborhoodSnapshot,
        features: [
          {
            ...neighborhoodSnapshot.features[0],
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [1, 2],
                  [3, 4],
                  [5, 6],
                  [1, 2],
                ],
              ],
            },
          },
        ],
      }),
    ).toThrow();
  });

  it("keeps the neighborhood toggle and retry independent of place categories and results", () => {
    const onFilters = vi.fn();
    const onShown = vi.fn();
    const onPolygonsShown = vi.fn();
    const onRetry = vi.fn();
    act(() =>
      root.render(
        <MemoryRouter>
          <NearbyPlaces
            sources={emptyPlaceSources()}
            filters={DEFAULT_PLACE_FILTERS}
            onFilters={onFilters}
            visiblePlaces={[park]}
            onSelect={vi.fn()}
            onRetry={vi.fn()}
            mapReady
            mapError={false}
            neighborhoods={{
              shown: true,
              onShown,
              polygonsShown: false,
              onPolygonsShown,
              loading: false,
              error: true,
              mapError: false,
              onRetry,
            }}
          />
        </MemoryRouter>,
      ),
    );
    const control = container.querySelector<HTMLInputElement>(
      ".transit-places-map-layers input",
    );
    expect(control.checked).toBe(true);
    expect(container.textContent).toContain(
      "Neighborhood boundaries could not be loaded",
    );
    expect(
      container.querySelector(".transit-place-result").textContent,
    ).toContain(park.name);
    act(() =>
      container
        .querySelector<HTMLButtonElement>(
          'button[aria-label="Retry Neighborhoods"]',
        )
        .click(),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
    act(() =>
      container
        .querySelector<HTMLInputElement>(".transit-places-polygon-toggle input")
        .click(),
    );
    expect(onPolygonsShown).toHaveBeenCalledWith(true);
    expect(onShown).not.toHaveBeenCalled();
    act(() => control.click());
    expect(onShown).toHaveBeenCalledWith(false);
    expect(onFilters).not.toHaveBeenCalled();
  });

  it("loads neighborhoods only when enabled and recovers after an independent fetch failure", async () => {
    const originalFetch = global.fetch;
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValue({ ok: true, json: async () => neighborhoodSnapshot });
    global.fetch = fetch;
    function Harness({ enabled }: { enabled: boolean }) {
      const { snapshot, error, retry } = useNeighborhoods(enabled);
      return (
        <button onClick={retry}>
          {error
            ? "Failed"
            : snapshot
              ? snapshot.features[0].properties.name
              : "Waiting"}
        </button>
      );
    }
    try {
      await act(async () => root.render(<Harness enabled={false} />));
      expect(fetch).not.toHaveBeenCalled();
      await act(async () => root.render(<Harness enabled />));
      expect(container.textContent).toBe("Failed");
      await act(async () => container.querySelector("button").click());
      expect(container.textContent).toBe("Example");
      expect(fetch).toHaveBeenLastCalledWith(
        expect.stringContaining("/data/places/neighborhoods.json"),
        expect.objectContaining({ cache: "reload" }),
      );
      await act(async () => root.render(<Harness enabled={false} />));
      expect(fetch).toHaveBeenCalledTimes(2);
      await act(async () => root.render(<Harness enabled />));
      expect(container.textContent).toBe("Example");
      expect(fetch).toHaveBeenCalledTimes(2);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("keeps neighborhoods beneath POIs, restores after style changes and removes only its own layers", () => {
    const sources = new Set<string>();
    const layers = new Set<string>(["nearby-places-park-points"]);
    const listeners = new Map<string, () => void>();
    const map = {
      getSource: vi.fn((id) => sources.has(id)),
      addSource: vi.fn((id) => sources.add(id)),
      getLayer: vi.fn((id) => layers.has(id)),
      addLayer: vi.fn((layer, _before?: string) => layers.add(layer.id)),
      getStyle: () => ({ layers: [...layers].map((id) => ({ id })) }),
      setLayoutProperty: vi.fn(),
      setPaintProperty: vi.fn(),
      on: vi.fn((name, handler) => listeners.set(name, handler)),
      off: vi.fn(),
      removeLayer: vi.fn((id) => layers.delete(id)),
      removeSource: vi.fn((id) => sources.delete(id)),
    };
    const onError = vi.fn();
    act(() =>
      root.render(
        <NearbyNeighborhoodsMap
          map={map as never}
          snapshot={neighborhoodSnapshot}
          polygonsShown={false}
          onError={onError}
        />,
      ),
    );
    expect(map.addSource).toHaveBeenCalledWith(
      NEIGHBORHOOD_SOURCE,
      expect.objectContaining({ data: neighborhoodSnapshot }),
    );
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "symbol",
        layout: expect.objectContaining({ "text-field": ["get", "name"] }),
      }),
      "nearby-places-park-points",
    );
    expect(
      map.addLayer.mock.calls.every(
        (call) => call[1] === "nearby-places-park-points",
      ),
    ).toBe(true);
    expect(map.setLayoutProperty).toHaveBeenLastCalledWith(
      NEIGHBORHOOD_LAYERS[0],
      "visibility",
      "none",
    );
    act(() =>
      root.render(
        <NearbyNeighborhoodsMap
          map={map as never}
          snapshot={neighborhoodSnapshot}
          polygonsShown
          onError={onError}
        />,
      ),
    );
    expect(map.setLayoutProperty).toHaveBeenLastCalledWith(
      NEIGHBORHOOD_LAYERS[0],
      "visibility",
      "visible",
    );
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      NEIGHBORHOOD_LAYERS[1],
      "line-width",
      2,
    );
    expect(
      map.setLayoutProperty.mock.calls.every(
        (call) => call[0] === NEIGHBORHOOD_LAYERS[0],
      ),
    ).toBe(true);
    expect(map.addSource).toHaveBeenCalledTimes(1);
    sources.clear();
    NEIGHBORHOOD_LAYERS.forEach((id) => layers.delete(id));
    act(() => listeners.get("style.load")());
    expect(sources.has(NEIGHBORHOOD_SOURCE)).toBe(true);
    expect(map.setLayoutProperty).toHaveBeenLastCalledWith(
      NEIGHBORHOOD_LAYERS[0],
      "visibility",
      "visible",
    );
    expect(onError).not.toHaveBeenCalledWith(true);
    act(() => root.render(null));
    expect(sources.size).toBe(0);
    expect([...layers]).toEqual(["nearby-places-park-points"]);
    expect(map.off).toHaveBeenCalledWith("style.load", expect.any(Function));
  });
});
