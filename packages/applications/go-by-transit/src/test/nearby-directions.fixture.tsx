import { vi } from "vitest";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { RouteDataResultSet } from "../api/trimet/interfaces/routes";
import {
  getAllRoutes,
  getRouteByIdAndDirection,
} from "../api/trimet/routeConfig";
import { getArrivals } from "../api/trimet/arrivals";
import NearbyDirections from "../view/nearby/components/NearbyDirections";

/** Three stops on route 54, in trip order. */
export const stops = [
  {
    locid: 101,
    seq: 10,
    desc: "Example First",
    dir: "E",
    tp: true,
    lat: 0,
    lng: 0,
  },
  {
    locid: 102,
    seq: 20,
    desc: "Example Middle",
    dir: "E",
    tp: false,
    lat: 1,
    lng: 1,
  },
  {
    locid: 103,
    seq: 30,
    desc: "Example Terminal",
    dir: "E",
    tp: true,
    lat: 2,
    lng: 2,
  },
];
/** Route 54 toward Example Terminal, with its stops out of order. */
export const route: RouteDataResultSet = {
  route: [
    {
      route: 54,
      id: 54,
      desc: "54 Example route",
      routeColor: "000000",
      routeSortOrder: 54,
      type: "B",
      dir: [
        {
          dir: 1,
          desc: "To Example Terminal",
          stop: [stops[2], stops[0], stops[1]],
        },
      ],
    },
  ],
};
/** Route 12, which serves the middle stop of {@link route}. */
export const connectingRoute = {
  ...route.route[0],
  route: 12,
  id: 12,
  desc: "12 Example Crosstown",
  dir: [
    { dir: 0, desc: "Outbound", stop: [stops[1]] },
    { dir: 1, desc: "Inbound", stop: [stops[1], { ...stops[2], locid: 999 }] },
  ],
};

/** Shows the router's query string, with a button that opens route 12's directions. */
function NavigationProbe() {
  const navigate = useNavigate();
  return (
    <>
      <output>{useLocation().search}</output>
      <button
        onClick={() =>
          navigate("/nearby/directions?route=12&direction=0&from=201")
        }
      >
        Another route
      </button>
    </>
  );
}

/**
 * Resets the route and arrival mocks and mounts a fresh container before each trip directions
 * test, and unmounts it after. The calling test file mocks `routeConfig` and `arrivals`.
 *
 * @returns The container, the selection and stop highlight callbacks, and helpers that render
 * the directions and choose a destination.
 */
export function setupNearbyDirectionsTest() {
  const loadRoute = vi.mocked(getRouteByIdAndDirection);
  const loadAllRoutes = vi.mocked(getAllRoutes);
  const loadArrivals = vi.mocked(getArrivals);
  let container: HTMLDivElement;
  let root: Root;
  const onSelectionChanged = vi.fn();
  const onStopHighlightChanged = vi.fn();

  beforeEach(() => {
    loadRoute.mockReset();
    loadRoute.mockResolvedValue(route);
    loadAllRoutes.mockReset();
    loadAllRoutes.mockResolvedValue({
      route: [...route.route, connectingRoute],
    });
    loadArrivals.mockReset();
    loadArrivals.mockResolvedValue({
      arrival: [],
      queryTime: String(Date.now()),
      location: [],
      detour: [],
    });
    onSelectionChanged.mockReset();
    onStopHighlightChanged.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  async function render(
    query = "route=54&direction=1&from=101",
    showTripTimes = false,
    showTrip = false,
  ) {
    await act(async () =>
      root.render(
        <MemoryRouter initialEntries={[`/nearby/directions?${query}`]}>
          <NearbyDirections
            onSelectionChanged={onSelectionChanged}
            onStopHighlightChanged={onStopHighlightChanged}
            showTripTimes={showTripTimes}
            showTrip={showTrip}
          />
          <NavigationProbe />
        </MemoryRouter>,
      ),
    );
  }

  function openDestinations() {
    act(() => {
      container.querySelector<HTMLButtonElement>("#trip-destination").click();
    });
  }

  function chooseDestination(value: string) {
    if (!container.querySelector("#trip-destination-options")) {
      openDestinations();
      expect(
        container
          .querySelector(".scrollarea")
          .classList.contains("transit-directions-picking"),
      ).toBe(true);
    }
    act(() =>
      document
        .querySelector<HTMLButtonElement>(`[data-stop-id="${value}"]`)
        .click(),
    );
  }

  function searchDestinations(value: string) {
    const input = container.querySelector<HTMLInputElement>(
      '#trip-destination-options input[type="search"]',
    );
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  return {
    get container() {
      return container;
    },
    onSelectionChanged,
    onStopHighlightChanged,
    render,
    openDestinations,
    chooseDestination,
    searchDestinations,
  };
}
