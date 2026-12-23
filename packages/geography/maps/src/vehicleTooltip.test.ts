import { vi } from "vitest";
import { Map as MapboxMap, MapLayerMouseEvent, Popup } from "mapbox-gl";
import type { VehiclePosition } from "@overworld/trimet-client";
import { createVehicleTooltips } from "./vehicleTooltip";

vi.mock("mapbox-gl", () => ({ Popup: vi.fn() }));

const bus = {
  id: "4003",
  type: "bus",
  direction: undefined,
  longitude: -122.68,
  latitude: 45.51,
  time: 1800000000000,
  expires: 1800000060000,
} as VehiclePosition;

/** Returns the content of the tooltip for `vehicle` when the pointer is over it. */
function tooltipContent(
  vehicle: VehiclePosition,
  formatTime: (time: number) => string,
  routeDisplay: Record<number, string> = {},
) {
  let content: HTMLElement | undefined;
  const popup = {
    setLngLat: () => popup,
    setDOMContent: (element: HTMLElement) => {
      content = element;
      return popup;
    },
    addTo: () => popup,
    remove: () => popup,
    on: () => popup,
    addClassName: () => popup,
    removeClassName: () => popup,
    getElement: () => document.createElement("div"),
  };
  vi.mocked(Popup).mockImplementation(function () {
    return popup as unknown as Popup;
  });
  let hover: (event: MapLayerMouseEvent) => void;
  const map = {
    on: (name: string, _layer: unknown, handler: typeof hover) => {
      if (name === "mouseenter") hover = handler;
    },
    off: vi.fn(),
    getCanvas: () => document.createElement("canvas"),
  };
  const tooltip = createVehicleTooltips(
    map as unknown as MapboxMap,
    "vehicles",
    () => ({ vehicle, point: [vehicle.longitude, vehicle.latitude] }),
    vi.fn(),
    {
      routeDisplay,
      getRouteById: vi.fn(() => new Promise(() => {})),
      formatTime,
    },
  );
  hover({ features: [{ id: vehicle.id }] } as unknown as MapLayerMouseEvent);
  tooltip.dispose();
  return content;
}

describe("vehicle tooltip report time", () => {
  it("shows the time from the injected formatter as formatted text, not data", () => {
    const formatTime = vi.fn(() => "08:00:00 UTC");
    const reported = tooltipContent(bus, formatTime).querySelectorAll("dd")[3];
    expect(formatTime).toHaveBeenCalledWith(bus.time);
    expect(reported.textContent).toBe("08:00:00 UTC");
    expect(reported.hasAttribute("translate")).toBe(false);
  });
});

describe("vehicle tooltip names", () => {
  it("keeps TriMet's route name and sign in their own direction", () => {
    const content = tooltipContent(
      {
        ...bus,
        routeNumber: 15,
        destination: "15 Belmont/NW 23rd to Gateway TC",
      },
      () => "08:00:00 UTC",
      { 15: "15-Belmont/NW 23rd" },
    );
    const names = [...content.querySelectorAll('dd[translate="no"]')];
    expect(names.map((name) => name.innerHTML)).toEqual([
      "<bdi>15-Belmont/NW 23rd</bdi>",
      "<bdi>15 Belmont/NW 23rd to Gateway TC</bdi>",
    ]);
  });
});
