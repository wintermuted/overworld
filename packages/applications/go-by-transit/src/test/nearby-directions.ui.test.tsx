import { vi } from "vitest";
import { act } from "react";
import { RouteDataResultSet } from "../api/trimet/interfaces/routes";
import {
  getAllRoutes,
  getRouteByIdAndDirection,
} from "../api/trimet/routeConfig";
import {
  connectingRoute,
  route,
  setupNearbyDirectionsTest,
  stops,
} from "./nearby-directions.fixture";

vi.mock("../api/trimet/routeConfig");
vi.mock("../api/trimet/arrivals");
const loadRoute = vi.mocked(getRouteByIdAndDirection);
const loadAllRoutes = vi.mocked(getAllRoutes);

describe("Route-aware destination selection and connecting routes", () => {
  const fixture = setupNearbyDirectionsTest();
  const {
    onSelectionChanged,
    onStopHighlightChanged,
    render,
    openDestinations,
    chooseDestination,
    searchDestinations,
  } = fixture;

  it("truncates the route title without changing its subtitle or back link", async () => {
    const name = "54 Example route with a long descriptive name";
    loadRoute.mockResolvedValueOnce({
      route: [{ ...route.route[0], desc: name }],
    });
    await render();
    const title =
      fixture.container.querySelector<HTMLHeadingElement>("header h2");
    expect(title.textContent).toBe(name);
    expect(title.title).toBe(name);
    expect(title.classList.contains("transit-detail-title-truncated")).toBe(
      true,
    );
    expect(
      fixture.container.querySelector("header .transit-detail-subtitle")
        .textContent,
    ).toBe("To Example Terminal");
    expect(
      fixture.container
        .querySelector('header a[aria-label="Back"]')
        .getAttribute("href"),
    ).toBe("/nearby/simple-routes/54?stop=101&direction=1");
    chooseDestination("102");
    expect(
      fixture.container.querySelector("header .transit-detail-subtitle")
        .textContent,
    ).toBe("To Example Middle");
  });

  it("orders downstream choices and keeps destination, map focus and arrivals in sync", async () => {
    await render();
    expect(loadRoute).toHaveBeenCalledWith(54, 1);
    expect(fixture.container.querySelector("header h2").textContent).toBe(
      "54 Example route",
    );
    expect(
      fixture.container.querySelector("header .transit-detail-subtitle")
        .textContent,
    ).toBe("To Example Terminal");
    expect(
      fixture.container.querySelector(".transit-directions > div > h3"),
    ).toBeNull();
    expect(fixture.container.querySelector("#trip-origin")).toBeNull();
    expect(
      fixture.container.querySelector(".transit-boarding-stop").textContent,
    ).toContain("Board atExample First (101)");
    expect(
      fixture.container
        .querySelector(".transit-boarding-stop a")
        .getAttribute("href"),
    ).toBe("/nearby/simple-routes/54?stop=101&direction=1");
    const destination =
      fixture.container.querySelector<HTMLButtonElement>("#trip-destination");
    expect(fixture.container.querySelector("select")).toBeNull();
    expect(onSelectionChanged).toHaveBeenLastCalledWith(
      {
        routeId: 54,
        direction: 1,
        origin: stops[0],
        destination: undefined,
        destinationStops: stops.slice(1),
        onChooseDestination: expect.any(Function),
      },
      expect.any(Function),
    );
    const mapUpdates = onSelectionChanged.mock.calls.length;
    openDestinations();
    expect(onSelectionChanged).toHaveBeenCalledTimes(mapUpdates);
    expect(
      fixture.container.querySelector("#trip-destination-options"),
    ).not.toBeNull();
    expect(document.querySelector("dialog")).toBeNull();
    expect(
      Array.from(document.querySelectorAll("[data-stop-id]")).map((option) =>
        option.getAttribute("data-stop-id"),
      ),
    ).toEqual(["102", "103"]);
    expect(onSelectionChanged).toHaveBeenLastCalledWith(
      {
        routeId: 54,
        direction: 1,
        origin: stops[0],
        destination: undefined,
        destinationStops: stops.slice(1),
        onChooseDestination: expect.any(Function),
      },
      expect.any(Function),
    );
    chooseDestination("103");
    expect(
      fixture.container
        .querySelector(".scrollarea")
        .classList.contains("transit-directions-picking"),
    ).toBe(false);
    expect(
      fixture.container.querySelector("#trip-destination-options"),
    ).toBeNull();
    expect(fixture.container.querySelector('[role="status"]').textContent).toBe(
      "2 stops to Example Terminal.",
    );
    expect(fixture.container.querySelector("output").textContent).toContain(
      "from=101&to=103",
    );
    expect(onSelectionChanged).toHaveBeenLastCalledWith(
      {
        routeId: 54,
        direction: 1,
        origin: stops[0],
        destination: stops[2],
        destinationStops: stops.slice(1),
        onChooseDestination: expect.any(Function),
      },
      expect.any(Function),
    );
    expect(
      fixture.container.querySelector(".wm-btn-primary").getAttribute("href"),
    ).toBe("/nearby/directions/arrivals?route=54&direction=1&from=101&to=103");

    chooseDestination("102");
    expect(onSelectionChanged).toHaveBeenLastCalledWith(
      {
        routeId: 54,
        direction: 1,
        origin: stops[0],
        destination: stops[1],
        destinationStops: stops.slice(1),
        onChooseDestination: expect.any(Function),
      },
      expect.any(Function),
    );
    expect(destination.textContent).toBe("Example Middle (102)");
    expect(
      fixture.container.querySelector("header .transit-detail-subtitle")
        .textContent,
    ).toBe("To Example Middle");
    expect(fixture.container.querySelector("output").textContent).toContain(
      "from=101&to=102",
    );
    expect(fixture.container.querySelector('[role="status"]').textContent).toBe(
      "1 stop to Example Middle.",
    );
    expect(loadRoute).toHaveBeenCalledTimes(1);
  });

  it("restores a valid selection from the URL", async () => {
    await render("route=54&direction=1&from=101&to=102");
    expect(
      fixture.container.querySelector("#trip-destination").textContent,
    ).toBe("Example Middle (102)");
    expect(onSelectionChanged).toHaveBeenLastCalledWith(
      {
        routeId: 54,
        direction: 1,
        origin: stops[0],
        destination: stops[1],
        destinationStops: stops.slice(1),
        onChooseDestination: expect.any(Function),
      },
      expect.any(Function),
    );
  });

  it("uses a map stop choice as the destination without changing the route or boarding stop", async () => {
    await render("route=54&direction=1&from=101&to=103");
    openDestinations();
    const [selection] = onSelectionChanged.mock.calls.slice(-1)[0];
    expect(selection.showDestinationChoices).toBe(true);
    expect(selection.destinationStops).toEqual(stops.slice(1));
    act(() => selection.onChooseDestination(stops[1]));
    expect(
      fixture.container.querySelector("#trip-destination-options"),
    ).toBeNull();
    expect(
      onSelectionChanged.mock.calls.slice(-1)[0][0].showDestinationChoices,
    ).toBeUndefined();
    expect(
      fixture.container.querySelector("#trip-destination").textContent,
    ).toBe("Example Middle (102)");
    expect(fixture.container.querySelector("output").textContent).toContain(
      "route=54&direction=1&from=101&to=102",
    );
  });

  it("links pointer and keyboard stop highlights without redrawing the route, clearing on search and dismissal", async () => {
    await render("route=54&direction=1&from=102&to=103");
    await act(async () => openDestinations());
    expect(
      Array.from(fixture.container.querySelectorAll("[data-stop-id]")).map(
        (row) => row.getAttribute("data-stop-id"),
      ),
    ).toEqual(["103"]);
    expect(onSelectionChanged).toHaveBeenLastCalledWith(
      {
        routeId: 54,
        direction: 1,
        origin: stops[1],
        destination: stops[2],
        destinationStops: [stops[2]],
        showDestinationChoices: true,
        onChooseDestination: expect.any(Function),
      },
      expect.any(Function),
    );
    const selections = onSelectionChanged.mock.calls.length;
    const terminal = fixture.container.querySelector<HTMLButtonElement>(
      '[data-stop-id="103"]',
    );
    act(() =>
      terminal.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })),
    );
    expect(onStopHighlightChanged).toHaveBeenLastCalledWith(103);
    act(() =>
      terminal.dispatchEvent(new MouseEvent("mouseout", { bubbles: true })),
    );
    expect(onStopHighlightChanged).toHaveBeenLastCalledWith(undefined);
    act(() => terminal.focus());
    expect(onStopHighlightChanged).toHaveBeenLastCalledWith(103);
    act(() =>
      terminal.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })),
    );
    act(() =>
      terminal.dispatchEvent(new MouseEvent("mouseout", { bubbles: true })),
    );
    expect(onStopHighlightChanged).toHaveBeenLastCalledWith(103);
    act(() => terminal.blur());
    expect(onStopHighlightChanged).toHaveBeenLastCalledWith(undefined);
    act(() =>
      terminal.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })),
    );
    searchDestinations("not a stop");
    expect(fixture.container.querySelector("[data-stop-id]")).toBeNull();
    expect(onStopHighlightChanged).toHaveBeenLastCalledWith();
    expect(onSelectionChanged).toHaveBeenCalledTimes(selections);
    act(() =>
      fixture.container
        .querySelector<HTMLInputElement>('input[type="search"]')
        .dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        ),
    );
    expect(onStopHighlightChanged).toHaveBeenLastCalledWith();
    expect(onSelectionChanged).toHaveBeenCalledTimes(selections + 1);
    expect(onSelectionChanged).toHaveBeenLastCalledWith(
      {
        routeId: 54,
        direction: 1,
        origin: stops[1],
        destination: stops[2],
        destinationStops: [stops[2]],
        onChooseDestination: expect.any(Function),
      },
      expect.any(Function),
    );
  });

  it("shows other routes at exact downstream stops and searches by connecting route", async () => {
    loadAllRoutes.mockResolvedValueOnce({
      route: [
        ...route.route,
        connectingRoute,
        {
          ...connectingRoute,
          route: 208,
          dir: [{ ...connectingRoute.dir[0], stop: undefined }],
        },
      ],
    });
    await render("route=54&direction=1&from=101&to=103");
    expect(loadAllRoutes).not.toHaveBeenCalled();
    await act(async () => openDestinations());
    const middle = document.querySelector('[data-stop-id="102"]');
    const terminal = document.querySelector('[data-stop-id="103"]');
    const connection = middle.querySelector(".wm-badge");
    expect(connection.textContent).toBe("12");
    expect(connection.getAttribute("title")).toBe(
      "\u206812 Example Crosstown\u2069",
    );
    expect(connection.getAttribute("aria-label")).toBe("12 Example Crosstown");
    expect(middle.querySelectorAll(".wm-badge")).toHaveLength(1);
    expect(middle.textContent).not.toContain("54 Example route");
    expect(terminal.textContent).toContain("None reported at this stop");
    expect(terminal.textContent).not.toContain("12 Example Crosstown");
    expect(terminal.getAttribute("aria-pressed")).toBe("true");

    searchDestinations("Crosstown");
    expect(document.querySelector('[data-stop-id="102"]')).not.toBeNull();
    expect(document.querySelector('[data-stop-id="103"]')).toBeNull();
    chooseDestination("102");
    expect(
      fixture.container.querySelector("#trip-destination-options"),
    ).toBeNull();
    expect(fixture.container.querySelector("output").textContent).toContain(
      "from=101&to=102",
    );
    expect(
      fixture.container.querySelector("header .transit-detail-subtitle")
        .textContent,
    ).toBe("To Example Middle");
  });

  it.each(["Back", "Escape", "toggle"])(
    "collapses with %s without changing selection and restores focus",
    async (method) => {
      await render("route=54&direction=1&from=101&to=103");
      const trigger =
        fixture.container.querySelector<HTMLButtonElement>("#trip-destination");
      trigger.focus();
      await act(async () => openDestinations());
      const input = fixture.container.querySelector<HTMLInputElement>(
        'input[type="search"]',
      );
      expect(document.activeElement).toBe(input);
      await act(async () => {
        if (method === "Escape") {
          input.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
          );
        } else if (method === "toggle") {
          trigger.click();
        } else {
          const panel = fixture.container.querySelector(
            "#trip-destination-options",
          );
          expect(panel.textContent).not.toContain(
            "Stops ahead of your boarding stop",
          );
          panel
            .querySelector<HTMLButtonElement>(
              'header button[aria-label="Back"]',
            )
            .click();
        }
      });
      expect(
        fixture.container.querySelector("#trip-destination-options"),
      ).toBeNull();
      expect(document.activeElement).toBe(trigger);
      expect(
        fixture.container
          .querySelector(".scrollarea")
          .classList.contains("transit-directions-picking"),
      ).toBe(false);
      expect(fixture.container.querySelector("output").textContent).toContain(
        "from=101&to=103",
      );
      await act(async () => openDestinations());
      expect(loadAllRoutes).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["network failure", "invalid response"])(
    "reports %s for other routes and supports retry",
    async (reason) => {
      if (reason === "network failure") {
        loadAllRoutes.mockRejectedValueOnce(new Error("Offline"));
      } else {
        loadAllRoutes.mockResolvedValueOnce({ route: [] });
      }
      await render();
      await act(async () => openDestinations());
      expect(
        fixture.container.querySelector(
          '#trip-destination-options [role="alert"]',
        ).textContent,
      ).toContain("Could not load other routes");
      expect(
        document.querySelector<HTMLButtonElement>('[data-stop-id="102"]')
          .disabled,
      ).toBe(false);
      expect(
        fixture.container.querySelector("#trip-destination-options .wm-badge"),
      ).toBeNull();
      const retry = Array.from(
        fixture.container.querySelectorAll<HTMLButtonElement>(
          "#trip-destination-options button",
        ),
      ).find((button) => button.textContent === "Retry routes");
      await act(async () => retry.click());
      expect(loadAllRoutes).toHaveBeenCalledTimes(2);
      expect(
        fixture.container.querySelector(
          '#trip-destination-options [role="alert"]',
        ),
      ).toBeNull();
      expect(
        document
          .querySelector('[data-stop-id="102"] .wm-badge')
          .getAttribute("title"),
      ).toBe("\u206812 Example Crosstown\u2069");
      chooseDestination("102");
      expect(fixture.container.querySelector("output").textContent).toContain(
        "from=101&to=102",
      );
    },
  );

  it("allows stop selection before other-route data loads and ignores its late response", async () => {
    let resolveRoutes: (data: RouteDataResultSet) => void;
    loadAllRoutes.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRoutes = resolve;
        }),
    );
    await render();
    openDestinations();
    expect(
      fixture.container.querySelector(
        '#trip-destination-options [role="status"]',
      ).textContent,
    ).toContain("Loading other routes");
    chooseDestination("103");
    await act(async () =>
      resolveRoutes({ route: [...route.route, connectingRoute] }),
    );
    expect(
      fixture.container.querySelector("#trip-destination-options"),
    ).toBeNull();
    expect(fixture.container.querySelector("output").textContent).toContain(
      "from=101&to=103",
    );
  });
});
