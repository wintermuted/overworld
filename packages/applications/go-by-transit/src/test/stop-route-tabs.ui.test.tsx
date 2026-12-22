import { vi } from "vitest";
import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { getAlertsByLocationId } from "../api/trimet/alerts";
import { getArrivals } from "../api/trimet/arrivals";
import { Arrival, ArrivalData } from "../api/trimet/interfaces/arrivals";
import RootAppRoutes from "../routes/RootAppRoutes";

vi.mock("mapbox-gl", async () =>
  (await import("./directionsMapFixtures")).mapboxGlMock(),
);
vi.mock("../view/mainNav/containers/MainNavigationContainer", () => ({
  default: () => null,
}));
vi.mock("../component/map/Map", () => ({ default: () => null }));
vi.mock("../api/trimet/arrivals", () => ({ getArrivals: vi.fn() }));
vi.mock("../api/trimet/alerts", () => ({ getAlertsByLocationId: vi.fn() }));
vi.mock("../state/bookmarks/BookmarksProvider", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../state/bookmarks/BookmarksProvider")
  >()),
  useBookmarks: () => ({ stops: {} }),
  useBookmarkCommands: () => ({}),
}));

describe("stop page route tabs", () => {
  const arrival = (route: number): Arrival => ({
    id: `arrival-${route}`,
    locid: 368,
    dir: 1,
    route,
    scheduled: 1800000000000,
    estimated: 1800000060000,
    shortSign: `${route} Downtown`,
    feet: 500,
    status: "estimated",
    tripID: `trip-${route}`,
    vehicleID: `vehicle-${route}`,
    blockID: route,
    departed: false,
    detoured: false,
    fullSign: `${route} To Downtown`,
    newTrip: false,
    piece: "",
    dropOffOnly: false,
    blockPosition: null,
    inCongestion: false,
  });
  const arrivalData = {
    queryTime: 1800000000000,
    arrival: [arrival(15), arrival(54)],
    location: [
      {
        id: 368,
        desc: "SW Broadway & Main",
        dir: "Eastbound",
        lat: 45.52,
        lng: -122.68,
      },
    ],
  } as unknown as ArrivalData;

  function rows() {
    return within(screen.getByRole("table")).getAllByRole("row").slice(1);
  }

  function tab(name: string) {
    return within(
      screen.getByRole("navigation", { name: "Stop routes" }),
    ).getByRole("link", { name });
  }

  beforeEach(() => {
    vi.mocked(getArrivals).mockResolvedValue(arrivalData);
    vi.mocked(getAlertsByLocationId).mockResolvedValue({
      alert: [],
    } as Awaited<ReturnType<typeof getAlertsByLocationId>>);
    window.history.pushState({}, "", "/stop/368");
  });
  afterEach(() => window.history.pushState({}, "", "/"));

  it("filters arrivals by route without leaving the stop page", async () => {
    render(<RootAppRoutes />);
    await screen.findByRole("navigation", { name: "Stop routes" });
    expect(rows()).toHaveLength(2);

    const route54 = tab("54");
    expect(route54.getAttribute("href")).toBe("/stop/368/route/54");
    act(() => {
      fireEvent.click(route54);
    });
    expect(window.location.pathname).toBe("/stop/368/route/54");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("54");
    expect(tab("54").getAttribute("aria-current")).toBe("page");
    expect(tab("All").getAttribute("aria-current")).toBeNull();

    const all = tab("All");
    expect(all.getAttribute("href")).toBe("/stop/368");
    act(() => {
      fireEvent.click(all);
    });
    expect(window.location.pathname).toBe("/stop/368");
    expect(rows()).toHaveLength(2);
    expect(tab("All").getAttribute("aria-current")).toBe("page");
  });
});
