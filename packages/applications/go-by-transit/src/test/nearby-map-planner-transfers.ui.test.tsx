import { vi } from "vitest";
import { act } from "react";
import getCurrentPosition from "../api/geolocation/getCurrentPosition";
import { getWalkingPath } from "../api/mapbox/walking";
import { setNearbyStops } from "../view/nearby/util/mapbox/stopLocationMarker.util";
import { NEARBY_ROUTE_LINES } from "../view/nearby/util/mapbox/routeLines";
import {
  setupNearbyMapTest,
  mockVehicleFollow,
} from "./nearby-map-test.fixture";
import {
  mockPlannerOptions,
  plannerOptionHelpers,
} from "./nearby-map-planner.fixture";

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

describe("Nearby planner transfers, walking estimates and exit", () => {
  const fixture = setupNearbyMapTest();
  const { map, marker, layers, render, finishMapLoading, button } = fixture;

  it("shows transfers and walking estimates, colors each route, and removes only planner paths on exit", async () => {
    mockVehicleFollow();
    mockPlannerOptions();
    const { chooseTrip, iconColors } = plannerOptionHelpers(fixture);

    await render("/nearby/planner?from=101&to=202");
    const Marker = (await vi.importMock("mapbox-gl")).Marker;
    await act(async () => finishMapLoading());
    await chooseTrip(2);
    act(() => button("Get directions").click());
    const transferSteps = fixture.container.querySelectorAll(
      '[aria-label="Journey steps"] li',
    );
    expect(transferSteps).toHaveLength(3);
    expect(transferSteps[1].textContent).toContain(
      "Get off at\u2068Stop 202\u2069 (202)",
    );
    expect(transferSteps[2].textContent).toContain(
      "Board at\u2068Stop 202\u2069 (202)",
    );
    act(() => button("Back to planning").click());
    const transferMarker: HTMLButtonElement =
      Marker.mock.calls.slice(-2)[0][0].element;
    transferMarker.click();
    const transferPopup = document.getElementById(
      transferMarker.getAttribute("aria-controls"),
    );
    expect(transferPopup.textContent).toContain("Stop ID: 202");
    expect(
      Array.from(
        transferPopup.querySelectorAll("li"),
        (row) => row.textContent,
      ),
    ).toEqual(["Get off: Test route 45", "Board: Test route 46"]);
    expect(getWalkingPath).not.toHaveBeenCalled();
    const walkingGeometry = {
      type: "LineString" as const,
      coordinates: [
        [0.01, 0],
        [0.0105, 0],
        [0.011, 0.001],
      ],
    };
    vi.mocked(getWalkingPath).mockResolvedValue({
      status: "ready",
      meters: 100,
      seconds: 80,
      feature: { type: "Feature", properties: {}, geometry: walkingGeometry },
    });
    await act(async () => button("Toggle walking estimates").click());
    expect(getWalkingPath).toHaveBeenCalledTimes(1);
    expect(getWalkingPath).toHaveBeenCalledWith(
      [0.01, 0],
      [0.011, 0.001],
      expect.anything(),
    );
    expect(map.addSource).toHaveBeenLastCalledWith(
      "planner-itineraries",
      expect.objectContaining({
        data: expect.objectContaining({
          features: expect.arrayContaining([
            expect.objectContaining({
              properties: { trip: 2, legIndex: 0, walk: true },
              geometry: walkingGeometry,
            }),
          ]),
        }),
      }),
    );
    expect(map.setFilter).toHaveBeenCalledWith(
      "planner-itineraries-selected-walk",
      ["all", ["==", ["get", "trip"], 2], ["==", ["get", "walk"], true]],
    );
    await act(async () => button("Toggle walking estimates").click());
    expect(vi.mocked(getWalkingPath).mock.calls[0][2].aborted).toBe(true);
    expect(map.addSource).toHaveBeenLastCalledWith(
      "planner-itineraries",
      expect.objectContaining({
        data: expect.objectContaining({
          features: expect.not.arrayContaining([
            expect.objectContaining({
              properties: expect.objectContaining({ walk: true }),
            }),
          ]),
        }),
      }),
    );
    for (const [option, color] of [
      [3, "rgb(217, 25, 101)"],
      [4, "rgb(97, 166, 14)"],
      [5, "rgb(255, 197, 47)"],
      [6, "rgb(208, 95, 39)"],
    ] as const) {
      await chooseTrip(option);
      expect(iconColors()[1]).toBe(color);
    }
    await act(async () =>
      fixture.container
        .querySelector<HTMLAnchorElement>(
          '.transit-detail-header a[aria-label="Back"]',
        )
        .click(),
    );
    expect(map.removeSource).toHaveBeenCalledWith("planner-itineraries");
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(setNearbyStops).not.toHaveBeenCalled();
    expect(transferPopup.isConnected).toBe(false);
    expect(marker.remove).toHaveBeenCalledTimes(Marker.mock.calls.length);
    await act(async () =>
      fixture.container
        .querySelector<HTMLAnchorElement>(
          '.transit-nearby-tile[href="/nearby/simple-routes"]',
        )
        .click(),
    );
    expect(setNearbyStops).toHaveBeenCalled();
    expect([...layers]).toEqual([NEARBY_ROUTE_LINES]);
    expect(map.remove).not.toHaveBeenCalled();
  });
});
