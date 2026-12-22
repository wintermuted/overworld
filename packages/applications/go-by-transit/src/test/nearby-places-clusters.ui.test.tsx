import { vi, type Mock } from "vitest";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import {
  OSM_PLACE_CATEGORIES,
  PLACE_CATEGORIES,
} from "@overworld/places/catalog";
import { Popup } from "mapbox-gl";
import NearbyPlacesMap from "../view/nearby/components/NearbyPlacesMap";
import { park, pod } from "./nearbyPlacesFixtures";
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

describe("Nearby places clustered markers", () => {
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

  it("expands clusters, offers coincident locations, restores style layers and cleans up listeners", async () => {
    const sources = new Map<
      string,
      { setData: Mock; getClusterExpansionZoom: Mock; getClusterLeaves: Mock }
    >();
    const layers = new Set<string>();
    const images = new Set<string>();
    const listeners = new Map<string, (...args: unknown[]) => void>();
    const source = {
      setData: vi.fn(),
      getClusterExpansionZoom: vi.fn((_id, callback) => callback(null, 15)),
      getClusterLeaves: vi.fn((_id, _limit, _offset, callback) =>
        callback(null, [
          { properties: { id: park.id } },
          { properties: { id: pod.id } },
        ]),
      ),
    };
    const canvas = document.createElement("canvas");
    const fakeMap = {
      getSource: vi.fn((id) => sources.get(id)),
      addSource: vi.fn((id) => sources.set(id, source)),
      getLayer: vi.fn((id) => layers.has(id)),
      addLayer: vi.fn((layer) => layers.add(layer.id)),
      setFilter: vi.fn(),
      setLayoutProperty: vi.fn(),
      hasImage: vi.fn((id) => images.has(id)),
      addImage: vi.fn((id) => images.add(id)),
      removeImage: vi.fn((id) => images.delete(id)),
      getBounds: () => ({
        getWest: () => -122.8,
        getEast: () => -122.5,
        getSouth: () => 45.4,
        getNorth: () => 45.7,
      }),
      getCanvas: () => canvas,
      on: vi.fn((name, handler) => listeners.set(name, handler)),
      off: vi.fn(),
      removeLayer: vi.fn((id) => layers.delete(id)),
      removeSource: vi.fn((id) => sources.delete(id)),
      getZoom: vi.fn(() => 12),
      getMaxZoom: () => 22,
      easeTo: vi.fn(),
      queryRenderedFeatures: vi.fn(),
    };
    const onCoincident = vi.fn();
    const onSelect = vi.fn();
    const onError = vi.fn();
    const hoverPlace = {
      ...park,
      name: "Example <img> Park",
      address: "100 <b>Main</b> Street",
    };
    act(() =>
      root.render(
        <NearbyPlacesMap
          map={fakeMap as never}
          places={[hoverPlace, pod]}
          selectedId={park.id}
          onSelect={onSelect}
          onCoincident={onCoincident}
          onBounds={vi.fn()}
          onError={onError}
        />,
      ),
    );
    expect(fakeMap.addSource).toHaveBeenCalledWith(
      "nearby-places-park",
      expect.objectContaining({ cluster: true }),
    );
    expect(images.size).toBe(PLACE_CATEGORIES.length);
    expect(fakeMap.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "nearby-places-park-counts",
        layout: expect.objectContaining({
          "icon-image": "nearby-places-park-icon",
          "text-field": ["get", "point_count_abbreviated"],
        }),
      }),
    );
    expect(fakeMap.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "nearby-places-food-cart-pod-icons",
        layout: expect.objectContaining({
          "icon-image": "nearby-places-food-cart-pod-icon",
        }),
      }),
    );
    for (const category of PLACE_CATEGORIES) {
      expect(fakeMap.addLayer).toHaveBeenCalledWith(
        expect.objectContaining({
          id: `nearby-places-${category}-counts`,
          layout: expect.objectContaining({
            "icon-image": `nearby-places-${category}-icon`,
          }),
        }),
      );
      if (OSM_PLACE_CATEGORIES.includes(category)) {
        expect(fakeMap.addSource).toHaveBeenCalledWith(
          `nearby-places-${category}`,
          expect.objectContaining({
            attribution: expect.stringContaining(
              '<span translate="no">OpenStreetMap</span> contributors',
            ),
          }),
        );
      }
    }
    const popup = vi.mocked(Popup).mock.results.slice(-1)[0].value;
    fakeMap.queryRenderedFeatures.mockReturnValue([
      {
        source: "nearby-places-park",
        geometry: { type: "Point", coordinates: park.coordinates },
        properties: { id: park.id },
      },
    ]);
    act(() =>
      listeners.get("mousemove")({
        point: { x: 1, y: 1 },
        lngLat: { lng: -122.67 },
      }),
    );
    const content = popup.setDOMContent.mock.calls.slice(-1)[0][0];
    expect(content.textContent).toContain(hoverPlace.name);
    expect(content.textContent).toContain(hoverPlace.address);
    expect(content.querySelector("img, b")).toBeNull();
    expect(popup.addTo).toHaveBeenCalledWith(fakeMap);
    const removedBeforeLeave = popup.remove.mock.calls.length;
    act(() => canvas.dispatchEvent(new MouseEvent("mouseleave")));
    expect(popup.remove).toHaveBeenCalledTimes(removedBeforeLeave + 1);
    expect(canvas.style.cursor).toBe("");
    await act(async () => listeners.get("click")({ point: { x: 1, y: 1 } }));
    expect(onSelect).toHaveBeenCalledWith(park.id);
    fakeMap.queryRenderedFeatures.mockReturnValue([
      {
        source: "nearby-places-park",
        geometry: { type: "Point", coordinates: park.coordinates },
        properties: { id: park.id },
      },
      {
        source: "nearby-places-food-cart-pod",
        geometry: { type: "Point", coordinates: pod.coordinates },
        properties: { cluster: true, cluster_id: 2, point_count: 3 },
      },
    ]);
    act(() =>
      listeners.get("mousemove")({
        point: { x: 1, y: 1 },
        lngLat: { lng: -122.67 },
      }),
    );
    expect(
      popup.setDOMContent.mock.calls.slice(-1)[0][0].textContent,
    ).toContain(hoverPlace.name);
    await act(async () => listeners.get("click")({ point: { x: 1, y: 1 } }));
    expect(onSelect).toHaveBeenLastCalledWith(park.id);
    expect(fakeMap.easeTo).not.toHaveBeenCalled();
    fakeMap.queryRenderedFeatures.mockReturnValue([
      {
        source: "nearby-places-park",
        geometry: { type: "Point", coordinates: park.coordinates },
        properties: { cluster: true, cluster_id: 1, point_count: 2 },
      },
    ]);
    act(() =>
      listeners.get("mousemove")({
        point: { x: 1, y: 1 },
        lngLat: { lng: -122.67 },
      }),
    );
    expect(
      popup.setDOMContent.mock.calls.slice(-1)[0][0].textContent,
    ).toContain("2 parks");
    fakeMap.queryRenderedFeatures.mockReturnValueOnce([
      {
        source: "nearby-places-csa-pickup",
        geometry: { type: "Point", coordinates: pod.coordinates },
        properties: { cluster: true, cluster_id: 3, point_count: 3 },
      },
    ]);
    act(() =>
      listeners.get("mousemove")({
        point: { x: 2, y: 2 },
        lngLat: { lng: -122.67 },
      }),
    );
    expect(
      popup.setDOMContent.mock.calls.slice(-1)[0][0].querySelector("strong")
        .textContent,
    ).toBe("3 CSA pickups");
    await act(async () => listeners.get("click")({ point: { x: 1, y: 1 } }));
    expect(fakeMap.easeTo).toHaveBeenCalledWith({
      center: park.coordinates,
      zoom: 15,
    });
    fakeMap.getZoom.mockReturnValue(22);
    await act(async () => listeners.get("click")({ point: { x: 1, y: 1 } }));
    expect(onCoincident).toHaveBeenCalledWith([park.id, pod.id]);
    fakeMap.queryRenderedFeatures.mockReturnValue([
      { properties: { id: park.id } },
      { properties: { id: pod.id } },
    ]);
    await act(async () => listeners.get("click")({ point: { x: 1, y: 1 } }));
    expect(onCoincident).toHaveBeenCalledWith([park.id, pod.id]);
    act(() =>
      root.render(
        <NearbyPlacesMap
          map={fakeMap as never}
          places={[hoverPlace]}
          selectedId={park.id}
          onSelect={onSelect}
          onCoincident={onCoincident}
          onBounds={vi.fn()}
          onError={onError}
        />,
      ),
    );
    for (const suffix of [
      "clusters",
      "counts",
      "points",
      "icons",
      "selection",
    ]) {
      expect(fakeMap.setLayoutProperty).toHaveBeenCalledWith(
        `nearby-places-food-cart-pod-${suffix}`,
        "visibility",
        "none",
      );
    }
    expect(fakeMap.setLayoutProperty).toHaveBeenCalledWith(
      "nearby-places-park-points",
      "visibility",
      "visible",
    );
    fakeMap.setLayoutProperty.mockClear();
    act(() =>
      root.render(
        <NearbyPlacesMap
          map={fakeMap as never}
          places={[hoverPlace, pod]}
          selectedId={park.id}
          onSelect={onSelect}
          onCoincident={onCoincident}
          onBounds={vi.fn()}
          onError={onError}
        />,
      ),
    );
    for (const suffix of [
      "clusters",
      "counts",
      "points",
      "icons",
      "selection",
    ]) {
      expect(fakeMap.setLayoutProperty).toHaveBeenCalledWith(
        `nearby-places-food-cart-pod-${suffix}`,
        "visibility",
        "visible",
      );
    }
    sources.clear();
    layers.clear();
    images.clear();
    act(() => listeners.get("style.load")());
    expect(sources.size).toBe(PLACE_CATEGORIES.length);
    expect(onError).not.toHaveBeenCalledWith(true);
    act(() => root.render(null));
    expect(sources.size).toBe(0);
    expect(layers.size).toBe(0);
    expect(images.size).toBe(0);
    expect(fakeMap.off).toHaveBeenCalledTimes(5);
  });
});
