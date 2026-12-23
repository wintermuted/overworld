import { vi, type Mocked } from "vitest";
import { act } from "react";
import { Map as MapboxMap, Popup } from "mapbox-gl";
import {
  highlightNearbyStop,
  removeCurrentLocationMarkers,
  removeStopLocationLayers,
  setNearbyStops,
} from "../view/nearby/util/mapbox/stopLocationMarker.util";
import {
  highlightRouteInfoStop,
  showRouteInfo,
} from "../view/nearby/util/mapbox/routeInfo";
import { geometry, popupLines, selection } from "./directionsMapFixtures";

vi.mock("mapbox-gl", async () =>
  (await import("./directionsMapFixtures")).mapboxGlMock(),
);

describe("Nearby map route information and stop tooltips", () => {
  const originalFetch = global.fetch;
  let map: Mocked<MapboxMap>;
  const onError = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();
    (await vi.importMock("mapbox-gl")).configureMocks();
    map = vi.mocked(
      new MapboxMap({ container: document.createElement("div") }),
    );
    global.fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => geometry });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.useRealTimers();
  });

  it("highlights and restores the route-information stop marker", () => {
    highlightRouteInfoStop(map, 101);
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      "route-info-stops",
      "circle-color",
      ["case", ["==", ["get", "locid"], 101], "#ff0000", "#4264fb"],
    );
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      "route-info-stops",
      "circle-radius",
      ["case", ["==", ["get", "locid"], 101], 12, 6],
    );
    highlightRouteInfoStop(map);
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      "route-info-stops",
      "circle-color",
      "#4264fb",
    );
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      "route-info-stops",
      "circle-radius",
      6,
    );
    map.setPaintProperty.mockClear();
    map.getLayer.mockReturnValueOnce(undefined);
    highlightRouteInfoStop(map, 101);
    expect(map.setPaintProperty).not.toHaveBeenCalled();
  });

  it("shows a safe tooltip for list and map hovers, navigates on click, and removes handlers", async () => {
    const route = {
      route: 54,
      id: 54,
      desc: "Example",
      type: "bus",
      routeColor: "",
      routeSortOrder: 54,
      dir: [
        {
          dir: 0,
          desc: "Outbound",
          stop: [
            { ...selection.origin, desc: "<Example First>" },
            selection.destination,
          ],
        },
      ],
    };
    const onStopClick = vi.fn();
    let close: () => void;
    await act(async () => {
      close = showRouteInfo(map, route, onError, onStopClick);
    });
    const popup = vi.mocked(Popup).mock.results[0].value;
    const handler = (name: string) =>
      map.on.mock.calls.find(
        ([event, layer]) => event === name && layer === "route-info-stops",
      )[2] as (event?: any) => void;
    const enter = handler("mouseenter");
    const move = handler("mousemove");
    const leave = handler("mouseleave");
    const click = handler("click");
    const event = (id: number) => ({
      features: [{ properties: { locid: id } }],
      lngLat: { lng: 2 },
    });

    highlightRouteInfoStop(map, 101);
    expect(popupLines(popup)).toEqual([
      "<Example First>",
      "Stop ID: 101",
      "Route: 54",
    ]);
    expect(popup.setHTML).not.toHaveBeenCalled();
    expect(popup.setLngLat).toHaveBeenLastCalledWith([0, 0]);
    enter(event(103));
    expect(popupLines(popup)).toEqual([
      "Example Last",
      "Stop ID: 103",
      "Route: 54",
    ]);
    expect(map.setPaintProperty).toHaveBeenLastCalledWith(
      "route-info-stops",
      "circle-radius",
      ["case", ["==", ["get", "locid"], 103], 12, 6],
    );
    move(event(101));
    expect(popupLines(popup)).toEqual([
      "<Example First>",
      "Stop ID: 101",
      "Route: 54",
    ]);
    leave();
    expect(popupLines(popup)).toEqual([
      "<Example First>",
      "Stop ID: 101",
      "Route: 54",
    ]);
    highlightRouteInfoStop(map);
    expect(popup.remove).toHaveBeenCalled();
    click(event(103));
    click(event(999));
    expect(onStopClick).toHaveBeenCalledTimes(1);
    expect(onStopClick).toHaveBeenCalledWith(103);
    close();
    expect(map.off).toHaveBeenCalledWith(
      "mouseenter",
      "route-info-stops",
      enter,
    );
    expect(map.off).toHaveBeenCalledWith("mousemove", "route-info-stops", move);
    expect(map.off).toHaveBeenCalledWith(
      "mouseleave",
      "route-info-stops",
      leave,
    );
    expect(map.off).toHaveBeenCalledWith("click", "route-info-stops", click);
    expect(map.getCanvas().style.cursor).toBe("");
  });
  it("draws and removes nearby stops and the location markers without logging", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      setNearbyStops(map, { 101: { lat: 0, lng: 0, locid: 101 } }, vi.fn());
      removeStopLocationLayers(map);
      removeCurrentLocationMarkers(map);
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it("shares one tooltip between sidebar and map hover, restores focused stops and cleans up old listeners", () => {
    vi.useFakeTimers();
    const stops = {
      101: {
        desc: "Example First",
        dir: "E",
        lat: 0,
        lng: 0,
        locid: 101,
        route: [
          { desc: "54-Beaverton-Hillsdale Hwy", route: 54, type: "B", dir: [] },
          { desc: "54-Beaverton-Hillsdale Hwy", route: 54, type: "B", dir: [] },
          { desc: "56-Scholls Ferry Rd", route: 56, type: "B", dir: [] },
        ],
      },
      102: {
        desc: "Example Next",
        dir: "E",
        lat: 1,
        lng: 1,
        locid: 102,
        route: [],
      },
    };
    setNearbyStops(map, stops, vi.fn());
    const popup = vi.mocked(Popup).mock.results[0].value;
    highlightNearbyStop(map, 101);
    expect(popup.setLngLat).toHaveBeenLastCalledWith([0, 0]);
    expect(popupLines(popup)).toEqual(["Stop ID: 101", "Routes: 54, 56"]);
    expect(popup.addTo).toHaveBeenLastCalledWith(map);
    const enter = map.on.mock.calls.find(
      ([event]) => event === "mouseenter",
    )[2];
    const leave = map.on.mock.calls.find(
      ([event]) => event === "mouseleave",
    )[2];
    enter({ features: [{ properties: { locid: 102 } }], lngLat: { lng: 1 } });
    expect(popup.setLngLat).toHaveBeenLastCalledWith([1, 1]);
    expect(popupLines(popup)).toEqual(["Stop ID: 102"]);
    leave();
    expect(popup.setLngLat).toHaveBeenLastCalledWith([0, 0]);
    highlightNearbyStop(map);
    // It waits, so the pointer can move onto it.
    expect(popup.isOpen()).toBe(true);
    vi.advanceTimersByTime(300);
    expect(popup.isOpen()).toBe(false);
    expect(map.flyTo).not.toHaveBeenCalled();
    expect(map.fitBounds).not.toHaveBeenCalled();

    removeStopLocationLayers(map);
    expect(map.off).toHaveBeenCalledWith(
      "mouseenter",
      "stopLocationLayer",
      enter,
    );
    expect(map.off).toHaveBeenCalledWith(
      "mouseleave",
      "stopLocationLayer",
      leave,
    );
    expect(map.off).toHaveBeenCalledWith(
      "click",
      "stopLocationLayer",
      expect.any(Function),
    );
    popup.addTo.mockClear();
    highlightNearbyStop(map, 101);
    expect(popup.addTo).not.toHaveBeenCalled();
    setNearbyStops(map, stops, vi.fn());
    highlightNearbyStop(map, 102);
    expect(vi.mocked(Popup).mock.results[1].value.addTo).toHaveBeenCalledWith(
      map,
    );
    expect(popup.addTo).not.toHaveBeenCalled();
  });

  it("keeps the stop tooltip under the pointer, hides it on Escape and cleans up when the map is removed", () => {
    vi.useFakeTimers();
    setNearbyStops(
      map,
      {
        101: { lat: 0, lng: 0, locid: 101 },
        102: { lat: 1, lng: 1, locid: 102 },
      },
      vi.fn(),
    );
    const popup = vi.mocked(Popup).mock.results[0].value;
    highlightNearbyStop(map, 101);
    const element = popup.getElement.mock.results.at(-1).value as HTMLElement;

    element.dispatchEvent(new MouseEvent("mouseenter"));
    highlightNearbyStop(map);
    vi.advanceTimersByTime(1000);
    expect(popup.isOpen()).toBe(true);
    element.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(300);
    expect(popup.isOpen()).toBe(false);

    highlightNearbyStop(map, 101);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(popup.isOpen()).toBe(false);
    highlightNearbyStop(map, 101);
    expect(popup.isOpen()).toBe(false);
    highlightNearbyStop(map, 102);
    expect(popup.isOpen()).toBe(true);

    const removeListener = vi.spyOn(document, "removeEventListener");
    const onMapRemove = map.on.mock.calls.find(
      ([event]) => event === "remove",
    )[1];
    onMapRemove();
    expect(removeListener).toHaveBeenCalledWith(
      "keydown",
      expect.any(Function),
    );
    expect(map.off).toHaveBeenCalledWith("remove", onMapRemove);
    expect(popup.isOpen()).toBe(false);
    removeListener.mockRestore();
  });
});
