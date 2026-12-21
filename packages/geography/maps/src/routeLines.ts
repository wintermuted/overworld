import { LineLayerSpecification, Map } from "mapbox-gl";
import { Feature, LineString, MultiLineString } from "geojson";
import type {
  NearbyRouteDirections,
  RouteGeometryLoader,
} from "./transitTypes";

/** The id of the Mapbox source and layer that draw the nearby route lines. */
export const NEARBY_ROUTE_LINES = "nearby-route-lines";

/**
 * Draws the shapes of the routes near the user on a map, as faint lines.
 *
 * The shapes load in the background. A direction that fails to load is
 * skipped with a console warning.
 *
 * @param map - The map to draw on. It must have finished loading.
 * @param routes - The routes to draw and the directions of each.
 * @param getRouteGeometry - Loads the shape of a route direction.
 * @returns A function that cancels the requests and removes the lines.
 */
export function showNearbyRouteLines(
  map: Map,
  routes: NearbyRouteDirections,
  getRouteGeometry: RouteGeometryLoader,
): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const requests = Object.keys(routes).flatMap((routeId) =>
    Array.from(new Set(routes[Number(routeId)].directions)).map(
      async (direction) => {
        try {
          return await getRouteGeometry(routeId, direction, signal);
        } catch (error) {
          if (!signal.aborted)
            console.warn(
              `Could not load nearby route ${routeId}, direction ${direction}`,
              error,
            );
          return undefined;
        }
      },
    ),
  );
  void Promise.all(requests)
    .then((results) => {
      if (signal.aborted) return;
      const features = results.filter(
        (feature): feature is Feature<LineString | MultiLineString> =>
          feature !== undefined,
      );
      if (!features.length) return;
      map.addSource(NEARBY_ROUTE_LINES, {
        type: "geojson",
        data: { type: "FeatureCollection", features },
      });
      map.addLayer({
        id: NEARBY_ROUTE_LINES,
        source: NEARBY_ROUTE_LINES,
        type: "line",
        slot: "middle",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#0080ff",
          "line-emissive-strength": 1,
          "line-opacity": 0.6,
          "line-width": 3,
        },
      });
    })
    .catch((error) => {
      console.warn("Could not display nearby route lines", error);
    });

  return () => {
    controller.abort();
    removeRoutes(map, [NEARBY_ROUTE_LINES]);
  };
}

/**
 * Adds a line to a map, as a source and a layer that share one id.
 *
 * @param map - The map to draw on. It must have finished loading.
 * @param feature - The line to draw.
 * @param sourceId - The id of the new source and layer. Must not be in use.
 * @param paint - How to draw the line. Defaults to a thin dashed blue line.
 * @returns The same map, for chaining.
 * @throws The Mapbox error if the layer can't be added. The source is removed
 *   first.
 */
export function addMapboxLayer(
  map: Map,
  feature: Feature<LineString | MultiLineString>,
  sourceId: string,
  paint: LineLayerSpecification["paint"] = {
    "line-color": "#0080ff",
    "line-dasharray": [2, 4],
    "line-opacity": 0.8,
    "line-width": 2,
  },
): Map {
  map.addSource(sourceId, {
    data: {
      geometry: feature.geometry,
      properties: {},
      type: "Feature",
    },
    type: "geojson",
  });

  try {
    return map.addLayer({
      id: sourceId,
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint,
      source: sourceId,
      type: "line",
    });
  } catch (error) {
    if (map.getLayer(sourceId)) map.removeLayer(sourceId);
    map.removeSource(sourceId);
    throw error;
  }
}

/**
 * Adds a line layer for each route direction, skipping `undefined` features
 * and duplicates.
 *
 * @returns The layer id of each feature, `route-<route>_<direction>`.
 * @throws The Mapbox error if a layer can't be added, after removing the
 *   layers this call added.
 */
function addRouteLayers(
  mapBoxMap: Map,
  features: Array<Feature<LineString | MultiLineString> | undefined>,
): string[] {
  const sources = new Set<string>();
  const sourceIds: string[] = [];

  try {
    for (const feature of features) {
      if (feature) {
        const { route_number, direction } = feature.properties;
        const routeIdentifier = `${route_number}_${direction}`;
        const sourceId = `route-${routeIdentifier}`;
        sourceIds.push(sourceId);

        if (!sources.has(sourceId)) {
          sources.add(sourceId);
          addMapboxLayer(mapBoxMap, feature, sourceId);
        }
      }
    }
  } catch (error) {
    removeRoutes(mapBoxMap, [...sources]);
    throw error;
  }

  return sourceIds;
}

/**
 * Loads the shapes of routes and draws each direction as a dashed line.
 *
 * A direction that fails to load is skipped and logged to the console.
 *
 * @param mapBoxMap - The map to draw on. It must have finished loading.
 * @param nearbyRouteIds - The routes to draw and the directions of each.
 * @param getRouteGeometry - Loads the shape of a route direction.
 * @returns The ids of the layers drawn, `route-<route>_<direction>`, to pass to
 *   {@link removeRoutes} later.
 */
export async function setRoutes(
  mapBoxMap: Map,
  nearbyRouteIds: NearbyRouteDirections,
  getRouteGeometry: RouteGeometryLoader,
): Promise<string[]> {
  const promises = Object.entries(nearbyRouteIds).flatMap(([routeId, route]) =>
    route.directions.map((directionId) =>
      getRouteGeometry(routeId, directionId)
        .then((feature) => ({
          ...feature,
          properties: {
            ...feature.properties,
            route_number: routeId,
            direction: directionId,
          },
        }))
        .catch((error) => {
          console.error(error);
          return undefined;
        }),
    ),
  );
  return addRouteLayers(mapBoxMap, await Promise.all(promises));
}

/**
 * Removes layers and their sources from a map. Ids that aren't on the map are
 * ignored.
 *
 * @param map - The map to remove from.
 * @param routeLayers - The ids to remove. Each id names a layer and a source.
 * @returns The same map, for chaining.
 */
export function removeRoutes(map: Map, routeLayers: readonly string[]): Map {
  for (const layerId of new Set(routeLayers)) {
    if (map.getLayer(layerId)) {
      map.removeLayer(layerId);
    }
    if (map.getSource(layerId)) {
      map.removeSource(layerId);
    }
  }

  return map;
}
