import { vi } from "vitest";
import type { DirectionsSelection } from "../view/nearby/util/mapbox/directionsSelection";

/** Returns a mock of mapbox-gl for the nearby map tests; call its configureMocks before each test. */
export function mapboxGlMock() {
  const createMap = function () {
    return {
      getContainer: vi
        .fn()
        .mockReturnValue({ clientWidth: 800, clientHeight: 400 }),
      getCanvas: vi
        .fn()
        .mockReturnValue(global.document.createElement("canvas")),
      getCenter: vi.fn().mockReturnValue({ lng: 0, lat: 0 }),
      getZoom: vi.fn().mockReturnValue(14),
      getLayoutProperty: vi.fn().mockReturnValue("visible"),
      setLayoutProperty: vi.fn(),
      fitBounds: vi.fn(),
      flyTo: vi.fn(),
      jumpTo: vi.fn(),
      loaded: vi.fn().mockReturnValue(true),
      on: vi.fn(),
      off: vi.fn(),
      setPaintProperty: vi.fn(),
      addSource: vi.fn(),
      addLayer: vi.fn(),
      moveLayer: vi.fn(),
      getLayer: vi.fn().mockReturnValue({ id: "directions-route" }),
      getSource: vi.fn().mockReturnValue({ type: "geojson" }),
      removeLayer: vi.fn(),
      removeSource: vi.fn(),
    };
  };
  const createBounds = function () {
    return {
      extend: vi.fn().mockReturnThis(),
      isEmpty: vi.fn().mockReturnValue(false),
    };
  };
  const createMarker = function () {
    return {
      setLngLat: vi.fn().mockReturnThis(),
      setPopup: vi.fn().mockReturnThis(),
      addTo: vi.fn().mockReturnThis(),
      getElement: vi.fn().mockReturnValue(global.document.createElement("div")),
      remove: vi.fn(),
    };
  };
  const createPopup = function () {
    const listeners: Record<string, Array<() => void>> = {};
    const fire = (type: string) =>
      listeners[type]?.forEach((listener) => listener());
    let open = false;
    const popup = {
      // Like mapbox-gl, addTo closes an open popup first, and remove always
      // fires "close".
      addTo: vi.fn(() => {
        if (open) popup.remove();
        open = true;
        fire("open");
        return popup;
      }),
      getElement: vi.fn(() => global.document.createElement("div")),
      isOpen: vi.fn(() => open),
      on: vi.fn((type: string, listener: () => void) => {
        (listeners[type] ??= []).push(listener);
        return popup;
      }),
      remove: vi.fn(() => {
        open = false;
        fire("close");
        return popup;
      }),
      setDOMContent: vi.fn().mockReturnThis(),
      setHTML: vi.fn().mockReturnThis(),
      setLngLat: vi.fn().mockReturnThis(),
      setText: vi.fn().mockReturnThis(),
    };
    return popup;
  };
  const mocks = {
    Map: vi.fn(),
    LngLatBounds: vi.fn(),
    Marker: vi.fn(),
    Popup: vi.fn(),
  };
  return {
    ...mocks,
    default: mocks,
    configureMocks() {
      mocks.Map.mockImplementation(createMap);
      mocks.LngLatBounds.mockImplementation(createBounds);
      mocks.Marker.mockImplementation(createMarker);
      mocks.Popup.mockImplementation(createPopup);
    },
  };
}

/** A route 54 trip from Example First to Example Last. */
export const selection: DirectionsSelection = {
  routeId: 54,
  direction: 1,
  origin: {
    locid: 101,
    seq: 10,
    desc: "Example First",
    dir: "E",
    tp: true,
    lat: 0,
    lng: 0,
  },
  destination: {
    locid: 103,
    seq: 30,
    desc: "Example Last",
    dir: "E",
    tp: true,
    lat: 1,
    lng: 2,
  },
};

/** The route 54 line the route-information tests load. */
export const geometry = {
  type: "Feature",
  properties: { route_number: 54, direction: 1 },
  geometry: {
    type: "LineString",
    coordinates: [
      [0, 0],
      [1, 0],
      [2, 1],
    ],
  },
};

/** Returns the element a mocked popup last showed with `setDOMContent`. */
export function popupContent(popup: {
  setDOMContent: { mock: { lastCall?: unknown[] } };
}) {
  return popup.setDOMContent.mock.lastCall?.[0] as HTMLElement;
}

/** Returns the text of each line of a mocked popup's last content. */
export function popupLines(popup: {
  setDOMContent: { mock: { lastCall?: unknown[] } };
}) {
  return [...popupContent(popup).children].map((line) => line.textContent);
}
