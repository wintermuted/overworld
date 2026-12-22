import { vi } from "vitest";
import { act } from "react";
import { getNearbyStops } from "../api/trimet/stops";
import { getStopCatalog, StopCatalogStop } from "../api/trimet/stopCatalog";
import { findStops } from "../view/nearby/components/NearbyAreaSearch";
import { nearestStopName } from "../view/nearby/components/useNearbyLocation";
import { setupNearbyMapTest, stops } from "./nearby-map-test.fixture";

vi.mock("../view/nearby/components/NearbyVehicles", () => ({
  default: vi.fn(() => null),
}));
vi.mock("../view/nearby/util/useVehiclePositions", () => ({
  useVehiclePositions: () => ({
    vehicles: [],
    rejected: 0,
    status: "empty",
    retry: vi.fn(),
  }),
}));
vi.mock("../api/geolocation/getCurrentPosition");
vi.mock("../api/trimet/stops");
vi.mock("../api/trimet/arrivals");
vi.mock("../api/trimet/routeConfig");
vi.mock("../api/trimet/stopCatalog", async () => ({
  ...(await vi.importActual<typeof import("../api/trimet/stopCatalog")>(
    "../api/trimet/stopCatalog",
  )),
  getStopCatalog: vi.fn(),
}));
vi.mock("../api/trimet/tripplanner");
vi.mock("../view/nearby/util/mapbox/routeLines", async () => ({
  ...(await vi.importActual<
    typeof import("../view/nearby/util/mapbox/routeLines")
  >("../view/nearby/util/mapbox/routeLines")),
  getRouteGeometry: vi.fn(),
}));
vi.mock("../api/mapbox/walking");
vi.mock("../view/nearby/util/mapbox/routeInfo", () => ({
  highlightRouteInfoStop: vi.fn(),
  showRouteInfo: vi.fn(),
}));
vi.mock("../view/nearby/util/mapbox/initializeMap", () => ({
  initializeMap: vi.fn(),
}));
vi.mock("../view/nearby/components/NearbyPlacesMap", () => ({
  __esModule: true,
  default: vi.fn(),
}));
vi.mock("../view/nearby/util/mapbox/currentLocation", () => ({
  initializeCurrentLocationMarker: vi.fn(),
  setCurrentLocationMarker: vi.fn(),
}));
vi.mock("../view/nearby/util/mapbox/stopLocationMarker.util", () => ({
  highlightNearbyStop: vi.fn(),
  removeCurrentLocationMarkers: vi.fn(),
  removeStopLocationLayers: vi.fn(),
  setNearbyStops: vi.fn(),
  showStopDetailMarker: vi.fn(() => vi.fn()),
  updateStopMarkerColor: vi.fn(),
}));
vi.mock("mapbox-gl", () => {
  const Marker = vi.fn();
  return {
    __esModule: true,
    default: { accessToken: "pk.synthetic-test-token", Marker },
    Marker,
    Popup: class {
      content: HTMLElement;
      close: () => void;
      setLngLat() {
        return this;
      }
      setDOMContent(content: HTMLElement) {
        this.content = content;
        return this;
      }
      setText(text: string) {
        this.content = globalThis.document.createElement("div");
        this.content.textContent = text;
        return this;
      }
      on(_event: string, close: () => void) {
        this.close = close;
        return this;
      }
      addTo() {
        this.content.ownerDocument.body.appendChild(this.content);
        return this;
      }
      isOpen() {
        return this.content.isConnected;
      }
      remove() {
        this.content?.remove();
        this.close?.();
      }
    },
    LngLatBounds: class {
      extend() {
        return this;
      }
    },
  };
});

describe("Nearby search around a stop or place", () => {
  const fixture = setupNearbyMapTest();
  const { map, render, finishMapLoading, button } = fixture;

  function catalogStop(stop: Partial<StopCatalogStop>): StopCatalogStop {
    return {
      ...stops.location[0],
      aliases: [],
      seq: 1,
      tp: false,
      ...stop,
    } as StopCatalogStop;
  }

  async function openAreaSearch() {
    const summary = Array.from(
      fixture.container.querySelectorAll("summary"),
    ).find((item) => item.textContent === "Search around a stop or place");
    await act(async () => summary.click());
    return summary;
  }

  async function typeAreaSearch(value: string) {
    const input = fixture.container.querySelector<HTMLInputElement>(
      '.transit-nearby-area-search input[type="search"]',
    );
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  function chosenStatus() {
    return fixture.container.querySelector(".transit-nearby-area-search-chosen")
      .textContent;
  }

  function locationStatus() {
    return fixture.container.querySelector(".transit-map-location-status")
      .textContent;
  }

  it("searches around a stop or place chosen by name instead of by moving the map", async () => {
    const hawthorne = catalogStop({
      locid: 2643,
      desc: "SE Hawthorne & 39th",
      dir: "Westbound",
      lng: -122.62,
      lat: 45.51,
    });
    vi.mocked(getStopCatalog).mockResolvedValue({
      stops: [catalogStop({ locid: 101 }), hawthorne],
      routeCount: 1,
      directionCount: 1,
      stopReferenceCount: 2,
      incompleteRouteCount: 0,
      incompleteDirectionCount: 0,
      incompleteRouteNames: [],
      invalidStopCount: 0,
    });
    fixture.discoveryCatalog([fixture.discoveryPark]);
    await render("/nearby/stops");
    await act(async () => finishMapLoading());
    map.flyTo.mockClear();

    const summary = await openAreaSearch();
    expect(getStopCatalog).toHaveBeenCalled();
    await typeAreaSearch("hawthorne 39");
    const results = fixture.container.querySelector(
      '.transit-nearby-area-search ul[aria-label="Stops"]',
    );
    expect(results.textContent).toBe(
      "SE Hawthorne & 39thStop 2643 · Westbound",
    );
    expect(fixture.container.textContent).toContain("1 match.");
    await act(async () => button("SE Hawthorne & 39th").click());
    expect(getNearbyStops).toHaveBeenLastCalledWith(
      { coords: { longitude: -122.62, latitude: 45.51 } },
      1000,
    );
    expect(map.flyTo).toHaveBeenLastCalledWith(
      expect.objectContaining({ center: [-122.62, 45.51] }),
    );
    expect(locationStatus()).toBe("Near SE Hawthorne & 39th");
    expect(chosenStatus()).toBe(
      "Nearby is searching around SE Hawthorne & 39th.",
    );
    expect(summary.closest("details").open).toBe(false);
    expect(document.activeElement).toBe(summary);

    await openAreaSearch();
    await typeAreaSearch("example park");
    await act(async () => button("Example Park").click());
    expect(getNearbyStops).toHaveBeenLastCalledWith(
      { coords: { longitude: -122.67, latitude: 45.55 } },
      1000,
    );
    expect(locationStatus()).toBe("Near Example Park");
    expect(chosenStatus()).toBe("Nearby is searching around Example Park.");

    await act(async () => button("Search this area").click());
    expect(locationStatus()).toBe("Map center near Example stop");
    expect(chosenStatus()).toBe("");
  });

  it("names the stop nearest the map center and the dropped pin", async () => {
    await render("/nearby/stops");
    await act(async () => finishMapLoading());
    await act(async () => button("Search this area").click());
    expect(locationStatus()).toBe("Map center near Example stop");
    await act(async () => button("Drop a pin").click());
    expect(locationStatus()).toBe("Dropped pin near Example stop");
  });

  it("matches stops by every word of their ID, name or other names, exact IDs first", () => {
    const list = [
      catalogStop({ locid: 1, desc: "SE Hawthorne & 39th" }),
      catalogStop({ locid: 39, desc: "SW 5th & Oak", aliases: ["Pioneer"] }),
      catalogStop({ locid: 2, desc: "Hawthorne Blvd & 39th" }),
    ];
    const ids = (search: string) =>
      findStops(list, search).map(({ locid }) => locid);
    expect(ids("hawthorne 39")).toEqual([1, 2]);
    expect(ids("hawthorne")).toEqual([2, 1]);
    expect(ids("39")).toEqual([39, 1, 2]);
    expect(ids("pioneer")).toEqual([39]);
    expect(ids("  ")).toEqual([]);
    expect(
      nearestStopName(
        {
          ...stops,
          location: list.map((stop, index) => ({ ...stop, lng: index })),
        },
        { coords: { longitude: 1.9, latitude: 0 } },
      ),
    ).toBe("Hawthorne Blvd & 39th");
  });
});
