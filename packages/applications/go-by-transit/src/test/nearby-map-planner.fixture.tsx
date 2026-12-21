import { vi } from "vitest";
import { act } from "react";
import { getRouteById } from "../api/trimet/routeConfig";
import { buildStopCatalog, getStopCatalog } from "../api/trimet/stopCatalog";
import { planTrip } from "../api/trimet/tripplanner";
import { getRouteGeometry } from "../view/nearby/util/mapbox/routeLines";
import { stops } from "./nearby-map-test.fixture";

/**
 * Mocks a trip plan from stop 101 to stop 202 with seven options, one per route: 42, 100, 45,
 * 194, 2, 190 and 290. Option 3 (route 45) transfers to route 46 at stop 202, route 45 has no
 * shape, and route 42's shape has duplicate parts. The calling test file mocks `routeConfig`,
 * `stopCatalog`, `tripplanner` and `routeLines`.
 */
export function mockPlannerOptions() {
  const [origin, destination] = [101, 202].map((locid, index) => ({
    ...stops.location[0],
    locid,
    desc: `Stop ${locid}`,
    lng: index * 0.01,
    lat: 0,
    aliases: [],
    seq: index + 1,
    tp: false,
  }));
  const branded = {
    100: { desc: "MAX Blue Line", type: "R", routeColor: "1359AE" },
    190: { desc: "MAX Yellow Line", type: "R", routeColor: "FFC52F" },
    290: { desc: "MAX Orange Line", type: "R", routeColor: "D05F27" },
    194: {
      desc: "Portland Streetcar - A Loop",
      type: "R",
      routeColor: "D91965",
    },
    2: { desc: "FX2-Division", type: "B", routeColor: "61A60E" },
  };
  const configFor = (id: number) => ({
    id,
    route: id,
    desc: "Test route",
    type: "B",
    routeColor: "4679AA",
    routeSortOrder: id,
    ...branded[id],
    dir: [{ dir: 0, desc: "Eastbound", stop: [origin, destination] }],
  });
  vi.mocked(getStopCatalog).mockResolvedValue(
    buildStopCatalog({
      route: [42, 100, 45, 194, 2, 190, 290].map(configFor),
    }),
  );
  vi.mocked(getRouteById).mockImplementation(async (id) => ({
    route: [configFor(id)],
  }));
  vi.mocked(getRouteGeometry).mockImplementation(async (id) => {
    if (id === "45") throw new Error("No shape");
    if (id === "42")
      return {
        type: "Feature",
        properties: {},
        geometry: {
          type: "MultiLineString",
          coordinates: [
            [
              [0.01, 0],
              [0.005, 0.001],
            ],
            [
              [0, 0],
              [0.005, 0.001],
            ],
            [
              [0, 0],
              [0.005, 0.001],
            ],
          ],
        },
      };
    return {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [0, 0],
          [0.005, Number(id) / 100000],
          [0.01, 0],
        ],
      },
    };
  });
  vi.mocked(planTrip).mockResolvedValue({
    success: true,
    partial: false,
    itineraries: [42, 100, 45, 194, 2, 190, 290].map((id, index) => ({
      id: String(id),
      duration: 15 + index,
      partial: false,
      legs: [
        {
          mode: "Walk",
          partial: false,
          from: { lon: 0.01, lat: 0 },
          to: { lon: 0.011, lat: 0.001 },
        },
        {
          mode: "Bus",
          partial: false,
          route: {
            internalNumber: id,
            number: String(id),
            name: `Test route ${id}`,
          },
          startTime: "11:58 PM",
          endTime: "12:11 AM",
          direction: "Eastbound",
          from: {
            stopId: origin.locid,
            description: origin.desc,
            lon: origin.lng,
            lat: origin.lat,
          },
          to: {
            stopId: destination.locid,
            description: destination.desc,
            lon: destination.lng,
            lat: destination.lat,
          },
        },
        ...(id === 45
          ? [
              {
                mode: "Bus",
                partial: false,
                route: {
                  internalNumber: 46,
                  number: "46",
                  name: "Test route 46",
                },
                from: {
                  stopId: destination.locid,
                  description: destination.desc,
                  lon: destination.lng,
                  lat: destination.lat,
                },
                to: {
                  stopId: 303,
                  description: "Stop 303",
                  lon: 0.02,
                  lat: 0,
                },
              },
            ]
          : []),
      ],
    })),
  });
}

/**
 * Returns helpers that find and choose the planner's trip options.
 *
 * @param fixture - The nearby map test whose container shows the planner.
 * @returns `option`, which returns an option's button by index, `chooseTrip`, which reopens the
 * options if needed and chooses one, and `iconColors`, which returns the color of each leg icon of
 * the chosen option.
 */
export function plannerOptionHelpers(fixture: {
  readonly container: HTMLElement;
}) {
  const option = (index: number) =>
    fixture.container.querySelectorAll<HTMLButtonElement>(
      ".transit-planner-options button",
    )[index];
  const chooseTrip = async (index: number) => {
    const edit = fixture.container.querySelector<HTMLButtonElement>(
      ".transit-planner-results .transit-planner-edit",
    );
    if (edit) act(() => edit.click());
    await act(async () => option(index).click());
  };
  const iconColors = () =>
    Array.from(
      fixture.container.querySelectorAll<SVGElement>(
        ".transit-planner-leg-icon",
      ),
      (icon) => icon.style.color,
    );
  return { option, chooseTrip, iconColors };
}
