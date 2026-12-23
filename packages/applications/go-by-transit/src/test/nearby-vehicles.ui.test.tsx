import { vi } from "vitest";
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Map as MapboxMap, Popup } from "mapbox-gl";
import { createVehicleLayer } from "@overworld/maps/transit";
import { TimeDisplayProvider, useTimeDisplay } from "@overworld/ui";
import i18n from "../i18n/config";
import { VehiclePosition } from "../api/trimet/interfaces/vehicles";
import NearbyVehicles from "../view/nearby/components/NearbyVehicles";

vi.mock("mapbox-gl", () => ({ Popup: vi.fn() }));
vi.mock("@overworld/maps/transit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@overworld/maps/transit")>()),
  createVehicleLayer: vi.fn(),
}));

describe("nearby vehicle report times", () => {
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
  const map = {
    on: vi.fn(),
    off: vi.fn(),
    getCanvas: () => document.createElement("canvas"),
    getContainer: () => document.createElement("div"),
  };
  const onError = vi.fn();
  const onFollow = vi.fn();
  let content: HTMLElement | undefined;
  let settings: ReturnType<typeof useTimeDisplay>;

  function SettingsProbe() {
    settings = useTimeDisplay();
    return null;
  }

  function reportTime() {
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: bus.id },
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: i18n.t("nearbyStops.vehicles.details"),
      }),
    );
    return content.querySelectorAll("dd")[3];
  }

  beforeEach(async () => {
    content = undefined;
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
    vi.mocked(createVehicleLayer).mockImplementation(
      (layerMap, _onError, follow, { createTooltips }) => {
        const tooltip = createTooltips(
          layerMap,
          "vehicles",
          (id) =>
            id === bus.id
              ? { vehicle: bus, point: [bus.longitude, bus.latitude] }
              : undefined,
          follow,
        );
        return {
          update: vi.fn(),
          follow: vi.fn(),
          openDetails: tooltip.openDetails,
          dispose: tooltip.dispose,
        } as unknown as ReturnType<typeof createVehicleLayer>;
      },
    );
    await i18n.changeLanguage("en-XA");
  });
  afterEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage("en");
  });

  it("follows the reader's clock and time zone settings without rebuilding the layer", () => {
    render(
      <TimeDisplayProvider deviceTimeZone="America/Los_Angeles">
        <SettingsProbe />
        <NearbyVehicles
          map={map as unknown as MapboxMap}
          vehicles={[bus]}
          onError={onError}
          onFollow={onFollow}
          followView="north-up"
        />
      </TimeDisplayProvider>,
    );
    // In en-XA, installPseudoFormats() formats like Swiss English with accented
    // letters, so the language's own clock is 24-hour.
    expect(reportTime().textContent).toBe("0:00:00");

    act(() => {
      settings.setFormat("12h");
      settings.setTimezone("utc");
    });
    const reported = reportTime();
    expect(reported.textContent).toMatch(/^8:00:00\sȧḿ\sŬŦƇ$/);
    expect(reported.hasAttribute("translate")).toBe(false);
    expect(createVehicleLayer).toHaveBeenCalledTimes(1);
  });
});
