import { vi } from "vitest";
import { Map as MapboxMap, MapLayerMouseEvent, Popup } from "mapbox-gl";
import { needsTimeZoneLabel } from "@overworld/i18n";
import type { VehiclePosition } from "@overworld/trimet-client";
import { createVehicleTooltips } from "./vehicleTooltip";

vi.mock("mapbox-gl", () => ({ Popup: vi.fn() }));
vi.mock("@overworld/i18n", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@overworld/i18n")>()),
  needsTimeZoneLabel: vi.fn(),
}));

describe("vehicle tooltip report time", () => {
  // 2027-01-15T08:00:00Z, midnight Pacific standard time.
  const bus = {
    id: "4003",
    type: "bus",
    direction: undefined,
    longitude: -122.68,
    latitude: 45.51,
    time: 1800000000000,
    expires: 1800000060000,
  } as VehiclePosition;

  function reportTime() {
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
      () => ({ vehicle: bus, point: [bus.longitude, bus.latitude] }),
      vi.fn(),
      { routeDisplay: {}, getRouteById: vi.fn() },
    );
    hover({ features: [{ id: bus.id }] } as unknown as MapLayerMouseEvent);
    tooltip.dispose();
    return content.querySelectorAll("dd")[3];
  }

  it("shows the time in TriMet's zone, naming the zone only when the device's clock differs", () => {
    vi.mocked(needsTimeZoneLabel).mockReturnValue(true);
    const labelled = reportTime();
    expect(labelled.textContent).toMatch(/^12:00:00\sAM\sPST$/);
    expect(labelled.getAttribute("translate")).toBe("no");
    expect(needsTimeZoneLabel).toHaveBeenCalledWith(
      "America/Los_Angeles",
      bus.time,
    );
    vi.mocked(needsTimeZoneLabel).mockReturnValue(false);
    expect(reportTime().textContent).toMatch(/^12:00:00\sAM$/);
  });
});
