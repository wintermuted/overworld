import { vi, type Mocked } from "vitest";
import { act } from "react";
import { LngLatBounds, Map as MapboxMap, Marker, Popup } from "mapbox-gl";
import { showDirectionsSelection } from "../view/nearby/util/mapbox/directionsSelection";
import { setRoutes } from "../view/nearby/util/mapbox/routeLines";
import { geometry, selection } from "./directionsMapFixtures";

vi.mock("mapbox-gl", async () =>
  (await import("./directionsMapFixtures")).mapboxGlMock(),
);

describe("Directions route geometry and endpoint framing", () => {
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

  it("draws actual route geometry and fits both labeled endpoint markers", async () => {
    let close: () => void;
    await act(async () => {
      close = showDirectionsSelection(map, selection, onError);
    });
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/data/trimet/geoJSON/54/54_1.json"),
      { signal: expect.any(AbortSignal) },
    );
    expect(map.addSource).toHaveBeenCalledWith("directions-route", {
      type: "geojson",
      data: { type: "Feature", geometry: geometry.geometry, properties: {} },
    });
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "directions-route",
        source: "directions-route",
        type: "line",
      }),
    );
    expect(LngLatBounds).toHaveBeenCalledWith([0, 0], [0, 0]);
    const bounds = vi.mocked(LngLatBounds).mock.results[0].value;
    expect(bounds.extend).toHaveBeenCalledWith([2, 1]);
    expect(map.fitBounds).toHaveBeenCalledWith(bounds, {
      padding: { top: 48, bottom: 48, left: 48, right: 48 },
      maxZoom: 16,
      duration: 500,
    });
    expect(map.flyTo).not.toHaveBeenCalled();
    expect(Marker).toHaveBeenCalledTimes(2);
    const markers = vi
      .mocked(Marker)
      .mock.results.map((result) => result.value);
    expect(markers[0].setLngLat).toHaveBeenCalledWith([0, 0]);
    expect(markers[1].setLngLat).toHaveBeenCalledWith([2, 1]);
    const popupText = (index: number) =>
      vi.mocked(vi.mocked(Popup).mock.results[index].value.setDOMContent).mock
        .calls[0][0].textContent;
    expect(popupText(0)).toBe("Board at: Example First (101)");
    expect(popupText(1)).toBe("Get off at: Example Last (103)");
    expect(onError).not.toHaveBeenCalled();
    close();
    expect(map.removeLayer).toHaveBeenCalledWith("directions-route");
    expect(map.removeSource).toHaveBeenCalledWith("directions-route");
  });

  it("limits padding for short mobile map panels", async () => {
    const container = document.createElement("div");
    Object.defineProperties(container, {
      clientWidth: { value: 300 },
      clientHeight: { value: 100 },
    });
    map.getContainer.mockReturnValue(container);
    await act(async () => showDirectionsSelection(map, selection, onError));
    expect(map.fitBounds).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        padding: { top: 45, bottom: 20, left: 48, right: 48 },
      }),
    );
  });

  it("shows only the two endpoint pins and the selected segment once a destination is chosen", async () => {
    const middle = {
      ...selection.destination,
      locid: 102,
      seq: 20,
      lng: 1,
      lat: 0,
    };
    await act(async () =>
      showDirectionsSelection(
        map,
        {
          ...selection,
          destination: middle,
          destinationStops: [middle, selection.destination],
        },
        onError,
      ),
    );

    expect(map.addSource).not.toHaveBeenCalledWith(
      "directions-stops",
      expect.anything(),
    );
    expect(map.addSource).toHaveBeenCalledWith(
      "directions-route",
      expect.objectContaining({
        data: expect.objectContaining({
          geometry: {
            type: "LineString",
            coordinates: [
              [0, 0],
              [1, 0],
            ],
          },
        }),
      }),
    );
    expect(
      vi
        .mocked(Marker)
        .mock.results.map(({ value }) => value.setLngLat.mock.calls[0][0]),
    ).toEqual([
      [0, 0],
      [1, 0],
    ]);
    expect(
      vi.mocked(LngLatBounds).mock.results[0].value.extend,
    ).not.toHaveBeenCalledWith([2, 1]);
  });

  it("draws a solid selected route and includes intervening road bends in the fitted bounds", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...geometry,
        geometry: {
          type: "LineString",
          coordinates: [
            [0, 0],
            [0, -2],
            [2, -2],
            [2, 1],
          ],
        },
      }),
    });
    await act(async () => showDirectionsSelection(map, selection, onError));
    const bounds = vi.mocked(LngLatBounds).mock.results[0].value;
    expect(bounds.extend).toHaveBeenCalledWith([0, -2]);
    expect(bounds.extend).toHaveBeenCalledWith([2, -2]);
    expect(map.fitBounds).toHaveBeenLastCalledWith(bounds, expect.anything());
    const layer = map.addLayer.mock.calls[0][0];
    expect(layer).toEqual(
      expect.objectContaining({
        paint: { "line-color": "#0080ff", "line-opacity": 1, "line-width": 4 },
      }),
    );
  });

  it("loads existing line GeometryCollections without discarding their parts", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...geometry,
        geometry: {
          type: "GeometryCollection",
          geometries: [
            {
              type: "LineString",
              coordinates: [
                [0, 0],
                [1, 0],
              ],
            },
            {
              type: "LineString",
              coordinates: [
                [1, 0],
                [2, 1],
              ],
            },
          ],
        },
      }),
    });
    await act(async () => showDirectionsSelection(map, selection, onError));
    expect(onError).not.toHaveBeenCalled();
    expect(map.addSource).toHaveBeenCalledWith(
      "directions-route",
      expect.objectContaining({
        data: expect.objectContaining({
          geometry: {
            type: "MultiLineString",
            coordinates: [
              [
                [0, 0],
                [1, 0],
              ],
              [
                [1, 0],
                [2, 1],
              ],
            ],
          },
        }),
      }),
    );
  });

  it("removes its markers and route overlay and ignores responses after cleanup", async () => {
    let resolveFetch: (response: object) => void;
    global.fetch = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const close = showDirectionsSelection(map, selection, onError);
    const signal = vi.mocked(global.fetch).mock.calls[0][1].signal;
    close();
    expect(signal.aborted).toBe(true);
    vi.mocked(Marker).mock.results.forEach((result) => {
      expect(result.value.remove).toHaveBeenCalledTimes(1);
    });
    await act(async () =>
      resolveFetch({ ok: true, json: async () => geometry }),
    );
    expect(map.addSource).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it.each([404, "invalid geometry"])(
    "reports %s without drawing a false route",
    async (failure) => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: failure !== 404,
        status: 404,
        statusText: "Not Found",
        json: async () => ({ type: "FeatureCollection", features: [] }),
      });
      await act(async () => showDirectionsSelection(map, selection, onError));
      expect(onError).toHaveBeenCalledTimes(1);
      expect(map.addLayer).not.toHaveBeenCalled();
    },
  );

  it("preserves other views' partial success when one route geometry is unavailable", async () => {
    vi.mocked(global.fetch)
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: "Not Found",
      })
      .mockResolvedValueOnce({ ok: true, json: async () => geometry });
    const routes = await setRoutes(map, {
      12: { directions: [0] },
      54: { directions: [1] },
    });
    expect(routes).toEqual(["route-54_1"]);
    expect(map.addLayer).toHaveBeenCalledTimes(1);
  });
});
