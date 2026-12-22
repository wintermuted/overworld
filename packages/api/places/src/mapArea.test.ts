import { createRequire } from "node:module";
import type { Feature, LineString, Polygon } from "geojson";
import {
  contextFeaturesInArea,
  type ContextSnapshot,
  type MapBounds,
} from "@overworld/places/contextOverlays";
import {
  linesInArea,
  parseLineOverlaySnapshot,
  type LineOverlaySnapshot,
} from "@overworld/places/lineOverlays";
import {
  neighborhoodNamesInArea,
  parseNeighborhoodSnapshot,
  type NeighborhoodSnapshot,
} from "@overworld/places/neighborhoods";
import { geometryInBounds } from "./mapArea";

const require = createRequire(import.meta.url);

// Pioneer Courthouse Square and a few blocks around it.
const downtown: MapBounds = [-122.685, 45.515, -122.675, 45.522];

const line = (
  name: string,
  coordinates: number[][],
  kind: "standard" | "caution" = "standard",
): Feature<LineString, LineOverlaySnapshot["features"][0]["properties"]> => ({
  type: "Feature",
  properties: { name, kind, detail: "" },
  geometry: { type: "LineString", coordinates },
});

describe("map area", () => {
  it("counts a line that crosses the area without a point inside it", () => {
    expect(
      geometryInBounds(
        {
          type: "LineString",
          coordinates: [
            [-122.69, 45.518],
            [-122.67, 45.518],
          ],
        },
        downtown,
      ),
    ).toBe(true);
    expect(
      geometryInBounds(
        {
          type: "LineString",
          coordinates: [
            [-122.69, 45.53],
            [-122.67, 45.53],
          ],
        },
        downtown,
      ),
    ).toBe(false);
  });

  it("counts a polygon around the area, but not one with the area in its hole", () => {
    const outer = [
      [-122.7, 45.5],
      [-122.66, 45.5],
      [-122.66, 45.54],
      [-122.7, 45.54],
      [-122.7, 45.5],
    ];
    const hole = [
      [-122.69, 45.51],
      [-122.67, 45.51],
      [-122.67, 45.53],
      [-122.69, 45.53],
      [-122.69, 45.51],
    ];
    const around: Polygon = { type: "Polygon", coordinates: [outer] };
    const ring: Polygon = { type: "Polygon", coordinates: [outer, hole] };
    expect(geometryInBounds(around, downtown)).toBe(true);
    expect(geometryInBounds(ring, downtown)).toBe(false);
  });

  it("lists each line name once for each kind", () => {
    const snapshot = {
      features: [
        line("SW Main St", [
          [-122.69, 45.518],
          [-122.67, 45.518],
        ]),
        line("SW Main St", [
          [-122.68, 45.516],
          [-122.68, 45.52],
        ]),
        line(
          "SW Main St",
          [
            [-122.679, 45.516],
            [-122.679, 45.52],
          ],
          "caution",
        ),
        line("N Faraway Rd", [
          [-122.6, 45.6],
          [-122.59, 45.6],
        ]),
      ],
    } as LineOverlaySnapshot;
    expect(linesInArea(snapshot, downtown)).toEqual([
      { name: "SW Main St", caution: false },
      { name: "SW Main St", caution: true },
    ]);
  });

  it("leaves out context features from the parts of a tile outside the area", () => {
    const point = (name: string, coordinates: number[]) => ({
      type: "Feature" as const,
      id: name,
      properties: { name, detail: "" },
      geometry: { type: "Point" as const, coordinates },
    });
    const snapshot: ContextSnapshot = {
      type: "FeatureCollection",
      category: "crossing-deficiencies",
      features: [
        point("SW 5TH AVE / SW MORRISON ST", [-122.678, 45.519]),
        point("N MARINE DR / MIDBLOCK", [-122.7, 45.6]),
      ],
    };
    expect(
      contextFeaturesInArea(snapshot, downtown).map(
        (feature) => feature.properties.name,
      ),
    ).toEqual(["SW 5TH AVE / SW MORRISON ST"]);
  });

  it("finds the published neighborhoods and bike routes downtown", () => {
    const neighborhoods: NeighborhoodSnapshot = parseNeighborhoodSnapshot(
      require("../../../../public/data/places/neighborhoods.json"),
    );
    expect(neighborhoodNamesInArea(neighborhoods, downtown)).toContain(
      "Portland Downtown",
    );
    const routes = parseLineOverlaySnapshot(
      require("../../../../public/data/places/recommended-bike-routes.json"),
      "recommended-bike-routes",
    );
    const names = linesInArea(routes, downtown).map(({ name }) => name);
    expect(names.length).toBeGreaterThan(0);
    expect(names.length).toBeLessThan(
      new Set(routes.features.map((feature) => feature.properties.name)).size,
    );
  });
});
