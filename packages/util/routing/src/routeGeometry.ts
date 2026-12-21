import {
  Feature,
  Geometry,
  LineString,
  MultiLineString,
  Position,
} from "geojson";

/** Options for {@link getRouteGeometry}. */
export interface RouteGeometryOptions {
  /** The URL the route data files are served under. */
  baseUrl: string;
  /** Cancels the request. When left out, the request can't be cancelled. */
  signal?: AbortSignal;
}

/**
 * Returns the lines in a geometry, including lines nested in collections.
 *
 * @throws `Error` if the geometry contains anything other than lines.
 */
function lineParts(geometry: Geometry): Position[][] {
  if (geometry.type === "LineString") {
    return [geometry.coordinates];
  }
  if (geometry.type === "MultiLineString") {
    return geometry.coordinates;
  }
  if (geometry.type === "GeometryCollection") {
    return geometry.geometries.flatMap(lineParts);
  }
  throw new Error(`Unsupported route geometry: ${geometry.type}`);
}

/** Returns a URL without its trailing slashes. */
function withoutTrailingSlashes(url: string) {
  // A loop rather than `/\/+$/`, which backtracks quadratically on a long run of slashes.
  let end = url.length;
  while (end > 0 && url[end - 1] === "/") end--;
  return url.slice(0, end);
}

/**
 * Loads the line a route follows in one direction, such as `0` or `1`, from
 * the TriMet GeoJSON files served under `baseUrl`. Geometry collections are
 * merged into one `MultiLineString`.
 *
 * @returns The route's line, as a GeoJSON feature.
 * @throws `Error` if the file can't be loaded or doesn't contain a line.
 */
export async function getRouteGeometry(
  routeId: string,
  directionId: number,
  { baseUrl, signal }: RouteGeometryOptions,
): Promise<Feature<LineString | MultiLineString>> {
  const routePath = `${routeId}/${routeId}_${directionId}.json`;
  const response = await fetch(
    `${withoutTrailingSlashes(baseUrl)}/data/trimet/geoJSON/${routePath}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(
      `Unable to load route geometry ${routePath}: ${response.status} ${response.statusText}`,
    );
  }
  const feature: Feature = await response.json();
  const geometry = feature?.geometry;
  if (geometry?.type === "GeometryCollection") {
    const coordinates = lineParts(geometry);
    if (!coordinates.length) {
      throw new Error(`Empty route geometry ${routePath}`);
    }
    return { ...feature, geometry: { type: "MultiLineString", coordinates } };
  }
  if (
    (geometry?.type !== "LineString" && geometry?.type !== "MultiLineString") ||
    !geometry.coordinates.length
  ) {
    throw new Error(`Invalid route geometry ${routePath}`);
  }
  return { ...feature, geometry };
}
