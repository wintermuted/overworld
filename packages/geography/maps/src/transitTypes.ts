import type { Feature, LineString, MultiLineString } from "geojson";
import type { RouteDataResultSet } from "@overworld/trimet-client";

/**
 * Loads the shape of one direction of a route, as a line in longitude and
 * latitude.
 *
 * Takes the route number as a string, the direction (`0` or `1`) and an
 * optional signal that cancels the request. The promise rejects if the shape
 * can't be loaded.
 */
export type RouteGeometryLoader = (
  routeId: string,
  direction: number,
  signal?: AbortSignal,
) => Promise<Feature<LineString | MultiLineString>>;

/** The directions served near the user for each route, by route number. */
export type NearbyRouteDirections = Record<
  number,
  { directions: readonly number[] }
>;

/** Route names and details that vehicle tooltips show. */
export interface VehicleRouteDetails {
  /** The short display name of each route, keyed by route number. */
  routeDisplay: Readonly<Record<number, string>>;
  /**
   * Loads a route's name and direction descriptions from TriMet.
   *
   * @param routeId - The route number.
   * @param signal - Cancels the request. Leave it out to never cancel.
   * @returns The TriMet route config result.
   */
  getRouteById(
    routeId: number,
    signal?: AbortSignal,
  ): Promise<RouteDataResultSet>;
}

/** The route details and time formatter that vehicle tooltips use. */
export interface VehicleTooltipOptions extends VehicleRouteDetails {
  /**
   * Formats when a vehicle reported its position, with seconds, in the
   * reader's language and time display settings, such as `3:05:12 PM`.
   * The tooltip shows the result untranslated.
   *
   * @param time - The report time, in milliseconds since the Unix epoch.
   */
  formatTime(time: number): string;
}
