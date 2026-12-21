import { vi, type Mocked } from "vitest";
import { act } from "react";
import { Map as MapboxMap, Popup } from "mapbox-gl";
import { showDirectionsSelection } from "../view/nearby/util/mapbox/directionsSelection";
import {
  setNearbyStops,
  showStopDetailMarker,
  updateStopMarkerColor,
} from "../view/nearby/util/mapbox/stopLocationMarker.util";
import { setCurrentLocationMarker } from "../view/nearby/util/mapbox/currentLocation";
import { showWalkingRoute } from "../view/nearby/util/mapbox/walkingRoute";
import { showRouteInfo } from "../view/nearby/util/mapbox/routeInfo";
import {
  geometry,
  popupContent,
  popupLines,
  selection,
} from "./directionsMapFixtures";

vi.mock("mapbox-gl", async () =>
  (await import("./directionsMapFixtures")).mapboxGlMock(),
);

describe("Nearby map markers, directions and walking overlays", () => {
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
  });

  it("opens a downstream stop popover on hover and chooses the exact destination", async () => {
    const stop = { ...selection.destination, desc: "<Example stop>" };
    const onChooseDestination = vi.fn();
    const close = showDirectionsSelection(
      map,
      {
        ...selection,
        destination: undefined,
        destinationStops: [stop],
        onChooseDestination,
      },
      onError,
    );
    const hover = map.on.mock.calls.find(
      ([event, layer]) => event === "mousemove" && layer === "directions-stops",
    )[2];
    hover({
      features: [{ properties: { locid: selection.origin.locid } }],
    } as Parameters<typeof hover>[0]);
    expect(Popup).toHaveBeenCalledTimes(1); // Boarding marker only.
    hover({ features: [{ properties: { locid: stop.locid } }] } as Parameters<
      typeof hover
    >[0]);
    const popup = vi.mocked(Popup).mock.results[1].value;
    const content = popup.setDOMContent.mock.calls[0][0] as HTMLElement;
    expect(content.querySelector("strong")?.textContent).toBe("<Example stop>");
    expect(content.textContent).toContain("Stop ID: 103");
    content.querySelector("button")?.click();
    expect(onChooseDestination).toHaveBeenCalledWith(stop);
    expect(popup.remove).toHaveBeenCalled();
    close();
    expect(map.off).toHaveBeenCalledWith(
      "mousemove",
      "directions-stops",
      hover,
    );
    await act(async () => {});
  });

  it("shows a selected-stop marker and its popup independently of nearby markers, then removes both", () => {
    const close = showStopDetailMarker(map, {
      id: 8455,
      desc: "<Example stop>",
      dir: "E",
      lat: 2,
      lng: 1,
      passengerCode: "E",
    });
    expect(map.addSource).toHaveBeenCalledWith(
      "stop-detail-marker",
      expect.objectContaining({
        data: expect.objectContaining({
          geometry: { type: "Point", coordinates: [1, 2] },
          properties: { locid: 8455 },
        }),
      }),
    );
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "stop-detail-marker",
        source: "stop-detail-marker",
      }),
    );
    const popup = vi.mocked(Popup).mock.results[0].value;
    expect(Popup).toHaveBeenCalledWith(
      expect.objectContaining({
        closeButton: false,
        closeOnClick: false,
        offset: 10,
      }),
    );
    expect(popup.setLngLat).toHaveBeenCalledWith([1, 2]);
    expect(popupLines(popup)).toEqual(["<Example stop>", "Stop ID: 8455"]);
    expect(
      popupContent(popup).querySelector("strong")?.getAttribute("translate"),
    ).toBe("no");
    expect(popup.setHTML).not.toHaveBeenCalled();
    expect(popup.addTo).toHaveBeenCalledWith(map);
    close();
    expect(popup.remove).toHaveBeenCalledTimes(1);
    expect(map.removeLayer).toHaveBeenCalledWith("stop-detail-marker");
    expect(map.removeSource).toHaveBeenCalledWith("stop-detail-marker");
  });

  it("removes the selected-stop source if its marker layer cannot be created", () => {
    map.addLayer.mockImplementationOnce(() => {
      throw new Error("Map unavailable");
    });
    expect(() =>
      showStopDetailMarker(map, {
        id: 8455,
        desc: "Example stop",
        dir: "E",
        lat: 2,
        lng: 1,
        passengerCode: "E",
      }),
    ).toThrow("Map unavailable");
    expect(map.removeSource).toHaveBeenCalledWith("stop-detail-marker");
  });

  it("removes marker resources if the stop popup cannot be created", () => {
    const failure = new Error("Popup unavailable");
    vi.mocked(Popup).mockImplementationOnce(function () {
      throw failure;
    });
    expect(() =>
      showStopDetailMarker(map, {
        id: 8455,
        desc: "Example stop",
        dir: "E",
        lat: 2,
        lng: 1,
        passengerCode: "E",
      }),
    ).toThrow(failure);
    expect(vi.mocked(Popup).mock.results.at(-1).value).toBe(failure);
    expect(map.removeLayer).toHaveBeenCalledWith("stop-detail-marker");
    expect(map.removeSource).toHaveBeenCalledWith("stop-detail-marker");
  });

  it("shows all directions and unique route stops, then restores nearby markers", async () => {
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
          stop: [selection.origin, selection.destination],
        },
        { dir: 1, desc: "Inbound", stop: [selection.destination] },
      ],
    };
    let close: () => void;
    await act(async () => {
      close = showRouteInfo(map, route, onError);
    });
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(map.addSource).toHaveBeenCalledWith(
      "route-info-stops",
      expect.objectContaining({
        data: expect.objectContaining({
          features: expect.arrayContaining([
            expect.objectContaining({
              properties: expect.objectContaining({ locid: 101 }),
            }),
            expect.objectContaining({
              properties: expect.objectContaining({ locid: 103 }),
            }),
          ]),
        }),
      }),
    );
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({ id: "route-info-0" }),
    );
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({ id: "route-info-1" }),
    );
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      "stopLocationLayer",
      "visibility",
      "none",
    );
    close();
    expect(map.removeLayer).toHaveBeenCalledWith("route-info-stops");
    expect(map.removeLayer).toHaveBeenCalledWith("route-info-0");
    expect(map.removeLayer).toHaveBeenCalledWith("route-info-1");
    expect(map.setLayoutProperty).toHaveBeenLastCalledWith(
      "stopLocationLayer",
      "visibility",
      "visible",
    );
    expect(map.jumpTo).toHaveBeenCalledWith(
      expect.objectContaining({ zoom: 14 }),
    );
  });

  it("reports failed geometry and ignores late responses after the panel closes", async () => {
    let resolveGeometry: (value: any) => void;
    global.fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("Unavailable"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveGeometry = resolve;
          }),
      );
    const route = {
      route: 54,
      id: 54,
      desc: "Example",
      type: "bus",
      routeColor: "",
      routeSortOrder: 54,
      dir: [
        { dir: 0, desc: "Outbound", stop: [selection.origin] },
        { dir: 1, desc: "Inbound", stop: [selection.destination] },
      ],
    };
    let close: () => void;
    await act(async () => {
      close = showRouteInfo(map, route, onError);
    });
    expect(onError).toHaveBeenCalledTimes(1);
    close();
    await act(async () =>
      resolveGeometry({ ok: true, json: async () => geometry }),
    );
    expect(map.addLayer).not.toHaveBeenCalledWith(
      expect.objectContaining({ id: "route-info-1" }),
    );
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("draws and cleans up only the walking overlay, preserving the bus route", () => {
    const close = showWalkingRoute(map, {
      geometry: {
        coordinates: [
          [0, 0],
          [0, 0.001],
          [0.001, 0.001],
        ],
        type: "LineString",
      },
      properties: {},
      type: "Feature",
    });
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "walking-access-route",
        paint: expect.objectContaining({
          "line-dasharray": [1, 2],
          "line-emissive-strength": 1,
        }),
      }),
    );
    expect(map.fitBounds).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        maxZoom: 16,
        padding: 40,
      }),
    );
    close();
    expect(map.removeLayer).toHaveBeenCalledWith("walking-access-route");
    expect(map.removeSource).toHaveBeenCalledWith("walking-access-route");
    expect(map.removeLayer).not.toHaveBeenCalledWith("directions-route");
    expect(map.removeSource).not.toHaveBeenCalledWith("directions-route");
  });

  it.each(["light", "dark"])(
    "keeps stop and location colors independent of %s basemap lighting",
    (theme) => {
      const previousTheme = document.documentElement.dataset.theme;
      document.documentElement.dataset.theme = theme;
      try {
        setNearbyStops(map, {}, ["54"], vi.fn());
        updateStopMarkerColor(map, "368", "#ff0000");
        setCurrentLocationMarker(map, 0, 0, 1000);
        expect(map.addLayer).toHaveBeenCalledWith(
          expect.objectContaining({
            id: "stopLocationLayer",
            paint: expect.objectContaining({
              "circle-color": "#4264fb",
              "circle-stroke-color": "#ffffff",
              "circle-emissive-strength": 1,
            }),
          }),
        );
        expect(map.setPaintProperty).toHaveBeenCalledWith(
          "stopLocationLayer",
          "circle-color",
          ["case", ["==", ["get", "locid"], 368], "#ff0000", "#4264fb"],
        );
        expect(map.addLayer).toHaveBeenCalledWith(
          expect.objectContaining({
            id: "currentLocationCircleLayer",
            paint: { "circle-emissive-strength": 1 },
          }),
        );
      } finally {
        if (previousTheme === undefined) {
          delete document.documentElement.dataset.theme;
        } else {
          document.documentElement.dataset.theme = previousTheme;
        }
      }
    },
  );

  it("restores nearby marker colors and ignores highlights after the layer is removed", () => {
    updateStopMarkerColor(map, "102", "#ff0000");
    expect(map.setPaintProperty).toHaveBeenLastCalledWith(
      "stopLocationLayer",
      "circle-color",
      ["case", ["==", ["get", "locid"], 102], "#ff0000", "#4264fb"],
    );
    updateStopMarkerColor(map, undefined, "#ff0000");
    expect(map.setPaintProperty).toHaveBeenLastCalledWith(
      "stopLocationLayer",
      "circle-color",
      "#4264fb",
    );
    map.setPaintProperty.mockClear();
    map.getLayer.mockReturnValue(undefined);
    updateStopMarkerColor(map, "102", "#ff0000");
    expect(map.setPaintProperty).not.toHaveBeenCalled();
  });
});
