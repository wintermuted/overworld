import { vi, type Mocked } from "vitest";
import { act } from "react";
import { LngLatBounds, Map as MapboxMap, Marker } from "mapbox-gl";
import {
  highlightDirectionsStop,
  showDirectionsSelection,
} from "../view/nearby/util/mapbox/directionsSelection";
import { geometry, selection } from "./directionsMapFixtures";

vi.mock("mapbox-gl", async () =>
  (await import("./directionsMapFixtures")).mapboxGlMock(),
);

describe("Directions downstream stops and destination choice", () => {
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

  it("shows downstream stops and fits the route from boarding to the terminus", async () => {
    const middle = {
      ...selection.destination,
      locid: 102,
      seq: 20,
      lng: 1,
      lat: 0,
    };
    const destinationStops = [middle, middle, selection.destination];
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...geometry,
        geometry: {
          coordinates: [[-1, 0], ...geometry.geometry.coordinates, [3, 1]],
          type: "LineString",
        },
      }),
    });
    let close: () => void;
    await act(async () => {
      close = showDirectionsSelection(
        map,
        {
          ...selection,
          destination: undefined,
          destinationStops,
        },
        onError,
      );
    });
    const stopSource = map.addSource.mock.calls.find(
      ([id]) => id === "directions-stops",
    )[1];
    expect(stopSource).toEqual({
      data: {
        features: [middle, selection.destination].map((stop) => ({
          geometry: { coordinates: [stop.lng, stop.lat], type: "Point" },
          properties: {
            color: "#4264fb",
            locid: stop.locid,
          },
          type: "Feature",
        })),
        type: "FeatureCollection",
      },
      type: "geojson",
    });
    expect(map.addSource).toHaveBeenCalledWith(
      "directions-route",
      expect.objectContaining({
        data: expect.objectContaining({ geometry: geometry.geometry }),
      }),
    );
    expect(map.moveLayer).toHaveBeenCalledWith(
      "directions-route",
      "directions-stops",
    );
    const bounds = vi.mocked(LngLatBounds).mock.results[0].value;
    expect(bounds.extend).toHaveBeenCalledWith([2, 1]);
    expect(bounds.extend).not.toHaveBeenCalledWith([-1, 0]);
    expect(bounds.extend).not.toHaveBeenCalledWith([3, 1]);
    expect(map.fitBounds).toHaveBeenLastCalledWith(bounds, expect.anything());
    expect(map.flyTo).not.toHaveBeenCalled();
    expect(Marker).toHaveBeenCalledTimes(1);
    expect(
      vi.mocked(Marker).mock.results[0].value.setLngLat,
    ).toHaveBeenCalledWith([0, 0]);
    close();
    expect(map.removeLayer).toHaveBeenCalledWith("directions-stops");
    expect(map.removeSource).toHaveBeenCalledWith("directions-stops");
  });

  it("highlights and restores a stop without refetching geometry or moving the camera", async () => {
    await act(async () =>
      showDirectionsSelection(
        map,
        {
          ...selection,
          showDestinationChoices: true,
          destinationStops: [selection.destination],
        },
        onError,
      ),
    );
    expect(map.addSource).toHaveBeenCalledWith(
      "directions-stops",
      expect.objectContaining({
        data: expect.objectContaining({
          features: [
            expect.objectContaining({
              properties: { locid: 103, color: "#c55316" },
            }),
          ],
        }),
      }),
    );
    const fits = map.fitBounds.mock.calls.length;
    highlightDirectionsStop(map, 103);
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      "directions-stops",
      "circle-color",
      ["case", ["==", ["get", "locid"], 103], "#ff0000", ["get", "color"]],
    );
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      "directions-stops",
      "circle-radius",
      ["case", ["==", ["get", "locid"], 103], 12, 8],
    );
    highlightDirectionsStop(map);
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      "directions-stops",
      "circle-color",
      ["get", "color"],
    );
    expect(map.setPaintProperty).toHaveBeenLastCalledWith(
      "directions-stops",
      "circle-radius",
      8,
    );
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(map.fitBounds).toHaveBeenCalledTimes(fits);
    expect(map.flyTo).not.toHaveBeenCalled();
    map.getLayer.mockReturnValue(undefined);
    map.setPaintProperty.mockClear();
    highlightDirectionsStop(map, 103);
    expect(map.setPaintProperty).not.toHaveBeenCalled();
  });

  it("shows and fits the remaining route even before a destination is chosen", async () => {
    const fullGeometry = {
      ...geometry,
      geometry: {
        type: "LineString",
        coordinates: [[-1, 0], ...geometry.geometry.coordinates, [3, 1]],
      },
    };
    global.fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => fullGeometry });
    await act(async () =>
      showDirectionsSelection(
        map,
        {
          ...selection,
          destination: undefined,
          destinationStops: [selection.destination],
        },
        onError,
      ),
    );
    expect(map.addSource).toHaveBeenCalledWith(
      "directions-route",
      expect.objectContaining({
        data: expect.objectContaining({ geometry: geometry.geometry }),
      }),
    );
    const bounds = vi.mocked(LngLatBounds).mock.results[0].value;
    expect(bounds.extend).not.toHaveBeenCalledWith([-1, 0]);
    expect(bounds.extend).not.toHaveBeenCalledWith([3, 1]);
    expect(map.fitBounds).toHaveBeenCalled();
    expect(map.flyTo).not.toHaveBeenCalled();
  });

  it("does not display upstream route geometry when boarding at the terminus", async () => {
    await act(async () =>
      showDirectionsSelection(
        map,
        {
          ...selection,
          origin: selection.destination,
          destination: undefined,
          destinationStops: [],
        },
        onError,
      ),
    );
    const source = map.addSource.mock.calls.find(
      ([id]) => id === "directions-route",
    )[1];
    expect(source.data.geometry.coordinates).toEqual([
      [2, 1],
      [2, 1],
    ]);
    const stopSource = map.addSource.mock.calls.find(
      ([id]) => id === "directions-stops",
    )[1];
    expect(stopSource.data.features).toEqual([]);
    const bounds = vi.mocked(LngLatBounds).mock.results[0].value;
    expect(bounds.extend).not.toHaveBeenCalledWith([0, 0]);
  });

  it("removes choosing markers and ignores a late route response after cancellation", async () => {
    let resolveFetch: (response: object) => void;
    global.fetch = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const close = showDirectionsSelection(
      map,
      {
        ...selection,
        destination: undefined,
        destinationStops: [selection.destination],
      },
      onError,
    );
    expect(map.flyTo).not.toHaveBeenCalled();
    close();
    await act(async () =>
      resolveFetch({ ok: true, json: async () => geometry }),
    );
    expect(map.removeSource).toHaveBeenCalledWith("directions-stops");
    expect(map.addSource).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it("focuses the boarding stop while a destination is still unselected", async () => {
    await act(async () =>
      showDirectionsSelection(
        map,
        { ...selection, destination: undefined },
        onError,
      ),
    );
    expect(map.flyTo).toHaveBeenCalledWith({ center: [0, 0], zoom: 16 });
    expect(map.fitBounds).not.toHaveBeenCalled();
    expect(Marker).toHaveBeenCalledTimes(1);
    expect(map.addLayer).toHaveBeenCalledTimes(1);
  });
});
