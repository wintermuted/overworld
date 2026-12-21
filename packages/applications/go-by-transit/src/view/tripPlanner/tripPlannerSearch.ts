import {
  endpointLabelForRequest,
  locationEndpoint,
  resolveStopReference,
  sameEndpoint,
  type PlannerEndpoint,
} from "@overworld/journeys";
import {
  PLACE_CATEGORIES,
  placeCategoryForId,
  type InterestPlace,
  type usePlaceCatalog,
} from "@overworld/places/catalog";
import distance from "@turf/distance";
import { readRecentJourneys } from "../../api/localstorage/recentJourneys";
import type { StopCatalogStop } from "../../api/trimet/stopCatalog";
import { parsePlannerCoordinates } from "../../api/trimet/tripplanner";
import {
  EMPTY_STOPS,
  sameEndpointMessage,
  type PlannerMessage,
} from "./TripPlannerModel";

/**
 * Reads recent stop-to-stop journeys from local storage.
 *
 * @returns The journeys, and whether storage was unavailable (in which case
 * `journeys` is empty).
 */
export function loadRecentTrips() {
  try {
    return { journeys: readRecentJourneys(), unavailable: false };
  } catch {
    return { journeys: [], unavailable: true };
  }
}

/**
 * Finds the stop closest to a point, ignoring stops without valid
 * coordinates.
 *
 * @param stops - The stops to search.
 * @param longitude - The point's longitude, in degrees.
 * @param latitude - The point's latitude, in degrees.
 * @returns The closest stop less than one mile away, or `undefined` when
 * there is none or the point is invalid.
 */
export function findNearestStop(
  stops: StopCatalogStop[],
  longitude: number,
  latitude: number,
) {
  const point = parsePlannerCoordinates(`${longitude},${latitude}`);
  let nearest: StopCatalogStop | undefined;
  let bestDistance = 1;
  if (!point) return undefined;
  for (const stop of stops) {
    if (!Number.isFinite(stop.lng) || !Number.isFinite(stop.lat)) continue;
    const miles = distance(point, [stop.lng, stop.lat], { units: "miles" });
    if (miles < bestDistance) {
      nearest = stop;
      bestDistance = miles;
    }
  }
  return nearest;
}

/**
 * Returns the message for a failed TriMet trip search.
 *
 * @param errorMessage - TriMet's error message, if it gave one.
 */
export function tripErrorMessage(errorMessage?: string): PlannerMessage {
  if (errorMessage?.startsWith("Uncertain Location")) {
    return { kind: "uncertainLocation", detail: errorMessage };
  }
  return errorMessage
    ? { kind: "apiError", detail: errorMessage }
    : { kind: "noTrip" };
}

/** Returns the `planTrip` location options for a trip between two endpoints. */
export function tripRequestLocations(
  origin: PlannerEndpoint,
  destination: PlannerEndpoint,
) {
  return {
    ...(origin.kind === "coord"
      ? { fromCoord: origin.value, fromPlace: origin.value }
      : { fromPlace: endpointLabelForRequest(origin) }),
    ...(destination.kind === "coord"
      ? { toCoord: destination.value, toPlace: destination.value }
      : { toPlace: endpointLabelForRequest(destination) }),
  };
}

/**
 * Finds the catalog places linked from the URL and whether the place
 * categories they need are still loading or failed to load.
 *
 * @param placeCatalog - The loaded place catalog.
 * @param params - The `fromPlaceId`, `toPlaceId`, `fromCoord` and `toCoord`
 *   URL search parameters. A place only matches when its coordinates equal
 *   the linked coordinates.
 */
export function linkedPlaces(
  placeCatalog: ReturnType<typeof usePlaceCatalog>,
  params: {
    fromPlaceId: string | null;
    toPlaceId: string | null;
    fromCoord: string | null;
    toCoord: string | null;
  },
) {
  const { fromPlaceId, toPlaceId, fromCoord, toCoord } = params;
  const find = (id: string | null, coord: string | null) =>
    placeCatalog.places.find(
      (place) => place.id === id && place.coordinates.join(",") === coord,
    );
  const required = PLACE_CATEGORIES.filter((category) =>
    [fromPlaceId, toPlaceId].some((id) => placeCategoryForId(id) === category),
  );
  const sources = placeCatalog.sources;
  return {
    fromNamedPlace: find(fromPlaceId, fromCoord),
    toNamedPlace: find(toPlaceId, toCoord),
    placesPending: required.some(
      (category) => !sources[category].snapshot && !sources[category].error,
    ),
    placesFailed: required.some((category) => sources[category].error),
  };
}

/**
 * Resolves the endpoints linked from the URL for a trip search.
 *
 * @param stops - The stop catalog, or `undefined` when stop references
 *   shouldn't be looked up yet.
 * @param linked - The linked location text (`null` when the endpoint is a
 *   stop reference), the stop reference and whether the location is
 *   coordinates, for each end.
 * @returns The endpoints, `undefined` for one that isn't resolved yet, and
 * whether a linked location is invalid.
 */
export function linkedEndpoints(
  stops: StopCatalogStop[] | undefined,
  linked: {
    fromLocation: string | null;
    toLocation: string | null;
    fromParam: string;
    toParam: string;
    fromCoord: boolean;
    toCoord: boolean;
  },
) {
  const resolve = (location: string | null, param: string, coord: boolean) => {
    if (location !== null) return locationEndpoint(location, coord);
    const stop = resolveStopReference(stops ?? EMPTY_STOPS, param).stop;
    return stop && { kind: "stop" as const, stop };
  };
  const origin = resolve(
    linked.fromLocation,
    linked.fromParam,
    linked.fromCoord,
  );
  const destination = resolve(
    linked.toLocation,
    linked.toParam,
    linked.toCoord,
  );
  const invalid =
    (linked.fromLocation !== null && !origin) ||
    (linked.toLocation !== null && !destination);
  return { origin, destination, invalid };
}

/**
 * Checks the endpoints the user entered before searching.
 *
 * @param from - The origin, as typed location text or a chosen stop.
 * @param to - The destination, as typed location text or a chosen stop.
 * @returns The endpoints with matching catalog places attached, or the
 * problem to show.
 */
export function validateSearch(
  from: { location?: string; stop?: StopCatalogStop; place?: InterestPlace },
  to: { location?: string; stop?: StopCatalogStop; place?: InterestPlace },
): { error: PlannerMessage } | { from: PlannerEndpoint; to: PlannerEndpoint } {
  const endpoint = (value: typeof from) => {
    const result =
      value.location !== undefined
        ? locationEndpoint(value.location)
        : value.stop && { kind: "stop" as const, stop: value.stop };
    if (
      result &&
      result.kind !== "stop" &&
      value.place?.coordinates.join(",") === result.value
    ) {
      result.interestPlace = value.place;
    }
    return result;
  };
  const origin = endpoint(from);
  const destination = endpoint(to);
  if (
    (from.location?.trim() && !origin) ||
    (to.location?.trim() && !destination)
  ) {
    return {
      error: { kind: "checkCoordinates", field: !origin ? "from" : "to" },
    };
  }
  if (!origin || !destination) return { error: { kind: "chooseEndpoints" } };
  if (sameEndpoint(origin, destination)) {
    return { error: sameEndpointMessage(origin, destination) };
  }
  return { from: origin, to: destination };
}
