import { vi } from "vitest";
import { Map as MapboxMap, MapLayerMouseEvent, Popup } from "mapbox-gl";
import type { VehiclePosition } from "@overworld/trimet-client";
import { createVehicleTooltips } from "./vehicleTooltip";

vi.mock("mapbox-gl", () => ({ Popup: vi.fn() }));

describe("vehicle tooltip report time", () => {
  const bus = {
    id: "4003",
    type: "bus",
    direction: undefined,
    longitude: -122.68,
    latitude: 45.51,
    time: 1800000000000,
    expires: 1800000060000,
  } as VehiclePosition;

  function reportTime(formatTime: (time: number) => string) {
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
      () => ({ vehicle: bus, point: [bus.longitude, bus.latitude] }),
      vi.fn(),
      { routeDisplay: {}, getRouteById: vi.fn(), formatTime },
    );
    hover({ features: [{ id: bus.id }] } as unknown as MapLayerMouseEvent);
    tooltip.dispose();
    return content.querySelectorAll("dd")[3];
  }

  it("shows the time from the injected formatter as formatted text, not data", () => {
    const formatTime = vi.fn(() => "08:00:00 UTC");
    const reported = reportTime(formatTime);
    expect(formatTime).toHaveBeenCalledWith(bus.time);
    expect(reported.textContent).toBe("08:00:00 UTC");
    expect(reported.hasAttribute("translate")).toBe(false);
  });
});
