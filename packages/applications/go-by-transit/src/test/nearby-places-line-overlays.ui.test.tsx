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
import {
  DEFAULT_LINE_OVERLAYS,
  LINE_CAUTION_COLOR,
  parseLineOverlaySnapshot,
  useLineOverlay,
} from "@overworld/places/lineOverlays";
import NearbyLineOverlayMap, {
  lineOverlaySource,
} from "../view/nearby/components/NearbyLineOverlayMap";
import { overlaySnapshot, park, snapshot } from "./nearbyPlacesFixtures";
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

describe("Places line overlays", () => {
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

  it.each([
    require("../../../../../public/data/places/park-trails.json"),
    require("../../../../../public/data/places/bicycle-network.json"),
    require("../../../../../public/data/places/recommended-bike-routes.json"),
  ])(
    "validates all published $category segments and rejects wrong geometries, categories and identities",
    (data) => {
      expect(
        parseLineOverlaySnapshot(data, data.category).features,
      ).toHaveLength(data.features.length);
      const example = overlaySnapshot(data.category);
      expect(() =>
        parseLineOverlaySnapshot(
          { ...example, features: [...example.features, ...example.features] },
          data.category,
        ),
      ).toThrow();
      expect(() =>
        parseLineOverlaySnapshot(
          {
            ...example,
            features: [
              {
                ...example.features[0],
                geometry: { type: "Point", coordinates: park.coordinates },
              },
            ],
          },
          data.category,
        ),
      ).toThrow();
      expect(() =>
        parseLineOverlaySnapshot(
          {
            ...example,
            features: [{ ...example.features[0], id: "portland:park:1" }],
          },
          data.category,
        ),
      ).toThrow();
    },
  );

  it.each([
    "park-trails",
    "bicycle-network",
    "recommended-bike-routes",
  ] as const)(
    "loads %s only when enabled and retries failures independently",
    async (category) => {
      const originalFetch = global.fetch;
      const fetch = vi
        .fn()
        .mockRejectedValueOnce(new Error("network"))
        .mockResolvedValue({
          ok: true,
          json: async () => overlaySnapshot(category),
        });
      global.fetch = fetch;
      function Harness({ enabled }: { enabled: boolean }) {
        const state = useLineOverlay(category, enabled);
        return (
          <button onClick={state.retry}>
            {state.error ? "Failed" : state.snapshot ? "Loaded" : "Waiting"}
          </button>
        );
      }
      try {
        await act(async () => root.render(<Harness enabled={false} />));
        expect(fetch).not.toHaveBeenCalled();
        await act(async () => root.render(<Harness enabled />));
        expect(container.textContent).toBe("Failed");
        await act(async () => container.querySelector("button").click());
        expect(container.textContent).toBe("Loaded");
        expect(fetch).toHaveBeenLastCalledWith(
          expect.stringContaining(`/data/places/${category}.json`),
          expect.objectContaining({ cache: "reload" }),
        );
        await act(async () => root.render(<Harness enabled={false} />));
        expect(fetch).toHaveBeenCalledTimes(2);
        await act(async () => root.render(<Harness enabled />));
        expect(container.textContent).toBe("Loaded");
        expect(fetch).toHaveBeenCalledTimes(2);
      } finally {
        global.fetch = originalFetch;
      }
    },
  );

  it("keeps line controls, legends and retries independent of place filters and neighborhood loading", () => {
    const onFilters = vi.fn(),
      onShown = vi.fn(),
      onRetry = vi.fn();
    const sources = {
      "park-trails": { loading: true, error: false, retry: vi.fn() },
      "bicycle-network": { loading: false, error: true, retry: vi.fn() },
      "recommended-bike-routes": {
        loading: false,
        error: false,
        retry: vi.fn(),
      },
    };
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
              shown: {
                "park-trails": true,
                "bicycle-network": true,
                "recommended-bike-routes": true,
              },
              sources,
              mapErrors: DEFAULT_LINE_OVERLAYS,
              onShown,
              onRetry,
            }}
          />
        </MemoryRouter>,
      ),
    );
    expect(
      container.querySelector(
        '[role="status"][aria-label="Loading Park trails..."]',
      ),
    ).not.toBeNull();
    expect(container.textContent).toContain(
      "Bicycle network could not be loaded",
    );
    expect(container.querySelector("#place-line-overlay-help")).toBeNull();
    const help = container.querySelector<HTMLButtonElement>(
      'button[aria-label="About Recommended bike routes"]',
    );
    expect(help.closest("label")).toBeNull();
    act(() => help.focus());
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(container.contains(tooltip)).toBe(false);
    expect(tooltip.textContent).toContain(
      "Optional reference lines, not turn-by-turn routes",
    );
    expect(tooltip.textContent).toContain(
      "Red dashes: difficult, higher-traffic or unclassified connections",
    );
    expect(help.getAttribute("aria-describedby")).toBe(tooltip.id);
    expect(onShown).not.toHaveBeenCalled();
    act(() =>
      help.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      ),
    );
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    expect(container.querySelector(".transit-place-result")).not.toBeNull();
    const toggle = container.querySelector<HTMLInputElement>(
      ".transit-places-line-toggle input",
    );
    act(() => toggle.click());
    expect(onShown).toHaveBeenCalledWith("park-trails", false);
    act(() =>
      container
        .querySelector<HTMLButtonElement>(
          'button[aria-label="Retry Bicycle network"]',
        )
        .click(),
    );
    expect(onRetry).toHaveBeenCalledWith("bicycle-network");
    expect(onFilters).not.toHaveBeenCalled();
  });

  it("orders line overlays below POIs, restores after style reload, surfaces draw failures and cleans up its own layers", () => {
    const category = "recommended-bike-routes";
    const source = lineOverlaySource(category);
    const sources = new Set<string>();
    const layers = new Set<string>(["nearby-places-park-points"]);
    const listeners = new Map<
      string,
      (event?: { error: Error; sourceId: string }) => void
    >();
    const map = {
      getSource: vi.fn((id) => sources.has(id)),
      addSource: vi.fn((id) => sources.add(id)),
      getLayer: vi.fn((id) => layers.has(id)),
      addLayer: vi.fn((layer, _before?: string) => layers.add(layer.id)),
      getStyle: () => ({ layers: [...layers].map((id) => ({ id })) }),
      on: vi.fn((name, handler) => listeners.set(name, handler)),
      off: vi.fn(),
      removeLayer: vi.fn((id) => layers.delete(id)),
      removeSource: vi.fn((id) => sources.delete(id)),
    };
    const onError = vi.fn();
    const data = overlaySnapshot(category);
    act(() =>
      root.render(
        <NearbyLineOverlayMap
          map={map as never}
          snapshot={data}
          onError={onError}
        />,
      ),
    );
    expect(
      map.addLayer.mock.calls.every(
        (call) => call[1] === "nearby-places-park-points",
      ),
    ).toBe(true);
    for (const [layer] of map.addLayer.mock.calls) {
      expect(layer.paint["line-width"][0]).toBe("interpolate");
      expect(layer.paint["line-width"][2]).toEqual(["zoom"]);
    }
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: source + "-caution",
        filter: ["==", ["get", "kind"], "caution"],
        paint: expect.objectContaining({
          "line-color": LINE_CAUTION_COLOR,
          "line-dasharray": [2, 1],
          "line-emissive-strength": 1,
        }),
      }),
      "nearby-places-park-points",
    );
    act(() =>
      listeners.get("error")({
        error: new Error("worker failure"),
        sourceId: source,
      }),
    );
    expect(onError).toHaveBeenLastCalledWith(category, true);
    layers.clear();
    layers.add("nearby-places-park-points");
    sources.clear();
    act(() => listeners.get("style.load")());
    expect(onError).toHaveBeenLastCalledWith(category, false);
    expect(sources.has(source)).toBe(true);
    act(() => root.render(null));
    expect(sources.size).toBe(0);
    expect([...layers]).toEqual(["nearby-places-park-points"]);
    expect(map.off).toHaveBeenCalledWith("style.load", expect.any(Function));
    expect(map.off).toHaveBeenCalledWith("error", expect.any(Function));
    map.addLayer.mockImplementation(() => layers);
    act(() =>
      root.render(
        <NearbyLineOverlayMap
          map={map as never}
          snapshot={data}
          onError={onError}
        />,
      ),
    );
    expect(onError).toHaveBeenLastCalledWith(category, true);
    act(() => root.render(null));
    map.addSource.mockImplementation(() => {
      throw new Error("draw failed");
    });
    act(() =>
      root.render(
        <NearbyLineOverlayMap
          map={map as never}
          snapshot={data}
          onError={onError}
        />,
      ),
    );
    expect(onError).toHaveBeenLastCalledWith(category, true);
  });
});
