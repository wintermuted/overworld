import { parsePlannerCoordinates } from "@overworld/trimet-client";
import type {
  StopCatalogStop,
  TripPlannerLocation,
} from "@overworld/trimet-client";
import type { InterestPlace } from "@overworld/places/catalog";

/**
 * A trip planner endpoint:
 *
 * - `stop`: a stop from the stop catalog.
 * - `place`: an address or place name.
 * - `coord`: a `"lon,lat"` coordinate string.
 *
 * `interestPlace` is set when the endpoint was picked from the places catalog.
 */
export type PlannerEndpoint =
  | { kind: "stop"; stop: StopCatalogStop }
  | { kind: "place" | "coord"; value: string; interestPlace?: InterestPlace };
/** Which end of a trip an endpoint is. */
export type EndpointField = "from" | "to";

/**
 * Returns the text to show for an endpoint.
 *
 * @param endpoint - The endpoint to describe.
 * @param resolved - The location the trip planner resolved a `place` endpoint
 *   to. When left out, the place's own value is shown.
 * @param placeName - Returns the name to show for a catalog place that its
 *   source doesn't name, in the user's language. Without it, such a place
 *   shows the endpoint's value.
 * @returns The stop's name and location ID, the catalog place's name, the
 *   resolved description or the endpoint's value.
 */
export function endpointLabel(
  endpoint: PlannerEndpoint,
  resolved?: TripPlannerLocation,
  placeName?: (place: InterestPlace) => string,
) {
  if (endpoint.kind === "stop")
    return `${endpoint.stop.desc} (${endpoint.stop.locid})`;
  if (endpoint.kind === "coord") {
    const place = endpoint.interestPlace;
    return place?.name || (place && placeName?.(place)) || endpoint.value;
  }
  return resolved?.description || endpoint.value;
}

/**
 * Returns the URL query parameters that describe an endpoint.
 *
 * @example
 * ```ts
 * endpointParams({ kind: "place", value: "PDX" }, "to"); // { toPlace: "PDX" }
 * ```
 */
export function endpointParams(
  endpoint: PlannerEndpoint,
  field: EndpointField,
): Record<string, string> {
  if (endpoint.kind === "stop") return { [field]: String(endpoint.stop.locid) };
  return {
    [`${field}${endpoint.kind === "coord" ? "Coord" : "Place"}`]:
      endpoint.value,
    ...(endpoint.interestPlace
      ? { [`${field}PlaceId`]: endpoint.interestPlace.id }
      : {}),
  };
}

/**
 * Turns text the user typed into a place or coordinate endpoint.
 *
 * @param value - The text the user typed.
 * @param coordinates - Whether to read the text as coordinates even if it
 *   doesn't look like them. Defaults to `false`.
 * @returns A `coord` endpoint when the text looks like coordinates, a `place`
 *   endpoint otherwise, or `undefined` when the text is blank or the
 *   coordinates are invalid.
 */
export function locationEndpoint(
  value: string,
  coordinates = false,
): PlannerEndpoint | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (
    coordinates ||
    /^[+\-.\d\s,]+$/.test(trimmed) ||
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)\s*,/.test(trimmed)
  ) {
    const point = parsePlannerCoordinates(trimmed);
    return point && { kind: "coord", value: point.join(",") };
  }
  return { kind: "place", value: trimmed };
}
