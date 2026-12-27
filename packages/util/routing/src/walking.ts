import type { Feature, LineString } from "geojson";

/** A stop to walk to. */
export interface WalkingStop {
  /** The stop's location ID, a positive integer. */
  locid: number;
  /** The stop's latitude, in degrees. */
  lat: number;
  /** The stop's longitude, in degrees. */
  lng: number;
}

/**
 * The walking distance and time to a stop:
 *
 * - `ready`: the walk is `meters` long and takes `seconds`.
 * - `unreachable`: there is no walking route.
 * - `uncertain`: a route was found, but an end of it is far from the walking
 *   network, so it may be wrong.
 */
export type WalkingEstimate =
  | { status: "ready"; meters: number; seconds: number }
  | { status: "unreachable" | "uncertain" };

/**
 * A walking route, with the same statuses as {@link WalkingEstimate}. A
 * `ready` route also has the path to draw on a map.
 */
export type WalkingRoute =
  | {
      status: "ready";
      meters: number;
      seconds: number;
      feature: Feature<LineString>;
    }
  | { status: "unreachable" | "uncertain" };

/**
 * Why a walking request failed, grouped by what the user can do about it:
 *
 * - `invalidInput`: the origin, a stop or a stop ID isn't valid.
 * - `notConfigured`: no Mapbox access token is set.
 * - `network`: Mapbox couldn't be reached.
 * - `rateLimited`: Mapbox's request limit was reached.
 * - `rejected`: Mapbox refused the request, such as for the token's
 *   restrictions.
 * - `invalidResponse`: Mapbox returned data that can't be read or used.
 * - `unknown`: anything else.
 */
export type WalkingErrorCode =
  | "invalidInput"
  | "notConfigured"
  | "network"
  | "rateLimited"
  | "rejected"
  | "invalidResponse"
  | "unknown";

/**
 * An error from a walking request. The message is English for logs; show the
 * user text for `code` instead.
 */
export class WalkingError extends Error {
  /**
   * Creates a walking error.
   *
   * @param message - The English message, for logs.
   * @param code - Why the request failed.
   */
  constructor(
    message: string,
    public readonly code: WalkingErrorCode,
  ) {
    super(message);
    this.name = "WalkingError";
    Object.setPrototypeOf(this, WalkingError.prototype);
  }
}

/** Returns the {@link WalkingErrorCode} for a caught error: `unknown` unless it's a {@link WalkingError}. */
export function walkingErrorCode(error: unknown): WalkingErrorCode {
  return error instanceof WalkingError ? error.code : "unknown";
}

/** A point Mapbox snapped a requested coordinate to. */
interface Waypoint {
  /** The distance from the requested coordinate, in meters. */
  distance: number;
  /** The snapped `[longitude, latitude]`. */
  location: number[];
}

/** The parts of a Mapbox Matrix API response that are used. */
interface MatrixResponse {
  /** The response status, such as `"Ok"` or `"NoRoute"`. */
  code: string;
  /** The walking distances, in meters, by source then destination. */
  distances?: Array<Array<number | null>>;
  /** The walking times, in seconds, by source then destination. */
  durations?: Array<Array<number | null>>;
  /** The snapped source points. */
  sources?: Waypoint[];
  /** The snapped destination points. */
  destinations?: Waypoint[];
}

/** The parts of a Mapbox Directions API response that are used. */
interface DirectionsResponse {
  /** The response status, such as `"Ok"` or `"NoRoute"`. */
  code: string;
  /** The routes found, best first, in meters and seconds. */
  routes?: Array<{ distance: number; duration: number; geometry: LineString }>;
  /** The snapped start and end points. */
  waypoints?: Waypoint[];
}

/** A cached value and when it expires. */
interface CacheEntry<T> {
  /** When the entry expires, in milliseconds since the epoch. */
  expires: number;
  /** The cached value. */
  value: T;
}

const CACHE_MS = 60000;
const MAX_SNAP_METERS = 50;
const estimateCache = new Map<string, CacheEntry<WalkingEstimate>>();
const routeCache = new Map<string, CacheEntry<WalkingRoute>>();
let accessToken = "";

/**
 * Sets the Mapbox access token for walking requests, and clears the cached
 * results. Walking requests fail until a token is set.
 */
export function setWalkingAccessToken(token: string) {
  accessToken = token;
  clearWalkingCache();
}

/** Clears the cached walking estimates and routes. */
export function clearWalkingCache() {
  estimateCache.clear();
  routeCache.clear();
}

/** Returns a cached value, or `undefined` if it is missing or has expired. */
function readCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
): T | undefined {
  const entry = cache.get(key);
  if (entry?.expires > Date.now()) return entry.value;
  cache.delete(key);
  return undefined;
}

/**
 * Caches a value for one minute, dropping the oldest entry when the cache has
 * more than 256.
 */
function remember<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T) {
  cache.set(key, { expires: Date.now() + CACHE_MS, value });
  if (cache.size > 256) cache.delete(cache.keys().next().value);
}

/**
 * Stops work when a request has been cancelled.
 *
 * @throws `DOMException` named `AbortError` if `signal` is aborted.
 */
function checkCancelled(signal: AbortSignal) {
  if (signal.aborted)
    throw new DOMException("Walking request cancelled", "AbortError");
}

/** Returns whether a point is a valid `[longitude, latitude]` pair. */
function validCoordinates(point: number[]): boolean {
  return (
    Array.isArray(point) &&
    point.length === 2 &&
    point.every(Number.isFinite) &&
    Math.abs(point[0]) <= 180 &&
    Math.abs(point[1]) <= 90
  );
}

/**
 * Checks that an origin and a stop can be routed between.
 *
 * @throws `WalkingError` with code `invalidInput` if the origin or stop
 *   coordinates, or the stop's ID, are invalid.
 */
function validateInput(origin: number[], stop: WalkingStop) {
  if (
    !validCoordinates(origin) ||
    !validCoordinates([stop.lng, stop.lat]) ||
    !Number.isSafeInteger(stop.locid) ||
    stop.locid <= 0
  ) {
    throw new WalkingError(
      "Walking estimates require valid current-location and stop coordinates.",
      "invalidInput",
    );
  }
}

/** Returns whether a Mapbox waypoint has valid coordinates and distance. */
function validWaypoint(point: Waypoint): boolean {
  return (
    !!point &&
    validCoordinates(point.location) &&
    Number.isFinite(point.distance) &&
    point.distance >= 0
  );
}

/** Returns whether a distance or duration is a finite, non-negative number. */
function validMetric(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/**
 * Requests walking data from a Mapbox API.
 *
 * @param endpoint - The Mapbox API to call.
 * @param coordinates - The `[longitude, latitude]` points to route between.
 * @param parameters - Extra query parameters for the API.
 * @param signal - Cancels the request.
 * @returns The parsed JSON response, unchecked.
 * @throws `DOMException` named `AbortError` if `signal` is aborted.
 * @throws `WalkingError` if no access token is set (`notConfigured`), the
 *   network request fails (`network`), the response is a 429 (`rateLimited`)
 *   or otherwise isn't OK (`rejected`), or its body isn't JSON
 *   (`invalidResponse`).
 */
async function request<T>(
  endpoint: "directions-matrix/v1" | "directions/v5",
  coordinates: number[][],
  parameters: Record<string, string>,
  signal: AbortSignal,
): Promise<T> {
  checkCancelled(signal);
  const token = accessToken;
  if (!token)
    throw new WalkingError(
      "Mapbox walking routing is not configured.",
      "notConfigured",
    );
  const query = new URLSearchParams({ ...parameters, access_token: token });
  const points = coordinates.map((point) => point.join(",")).join(";");
  let response: Response;
  try {
    response = await fetch(
      `https://api.mapbox.com/${endpoint}/mapbox/walking/${points}?${query}`,
      { cache: "no-store", signal },
    );
  } catch {
    checkCancelled(signal);
    throw new WalkingError(
      "Could not reach Mapbox walking routing. Check your connection and retry.",
      "network",
    );
  }
  checkCancelled(signal);
  if (response.status === 429) {
    throw new WalkingError(
      "Mapbox walking request limit reached. Wait before retrying.",
      "rateLimited",
    );
  }
  if (!response.ok) {
    throw new WalkingError(
      `Walking routing failed (HTTP ${response.status}). Check Mapbox routing access and token restrictions.`,
      "rejected",
    );
  }
  let result: T;
  try {
    result = await response.json();
  } catch {
    checkCancelled(signal);
    throw new WalkingError(
      "Mapbox returned unreadable walking routing data.",
      "invalidResponse",
    );
  }
  checkCancelled(signal);
  return result;
}

/** Returns the cache key for a walk from an origin to a stop. */
function stopKey(origin: number[], stop: WalkingStop) {
  return JSON.stringify([origin, stop.locid, stop.lng, stop.lat]);
}

/**
 * Finds the walking route from an origin to a stop, using a cached result
 * from the last minute if there is one.
 *
 * @param origin - The start point, as `[longitude, latitude]`.
 * @param stop - The stop to walk to.
 * @param signal - Cancels the request.
 * @throws `WalkingError` if the origin or stop is invalid, or the request
 *   fails.
 * @throws `DOMException` named `AbortError` if `signal` is aborted.
 */
export async function getWalkingRoute(
  origin: number[],
  stop: WalkingStop,
  signal: AbortSignal,
): Promise<WalkingRoute> {
  validateInput(origin, stop);
  return requestWalkingPath(
    origin,
    [stop.lng, stop.lat],
    stopKey(origin, stop),
    signal,
  );
}

/**
 * Finds the walking route between two points, using a cached result from the
 * last minute if there is one.
 *
 * @param origin - The start point, as `[longitude, latitude]`.
 * @param destination - The end point, as `[longitude, latitude]`.
 * @param signal - Cancels the request.
 * @throws `WalkingError` if either point is invalid, or the request fails.
 * @throws `DOMException` named `AbortError` if `signal` is aborted.
 */
export async function getWalkingPath(
  origin: number[],
  destination: number[],
  signal: AbortSignal,
): Promise<WalkingRoute> {
  if (!validCoordinates(origin) || !validCoordinates(destination)) {
    throw new WalkingError(
      "Walking paths require valid endpoint coordinates.",
      "invalidInput",
    );
  }
  return requestWalkingPath(
    origin,
    destination,
    JSON.stringify([origin, destination]),
    signal,
  );
}

/**
 * Finds the walking route between two points with the Mapbox Directions API,
 * and caches the result for one minute.
 *
 * @param origin - The start point, as `[longitude, latitude]`.
 * @param destination - The end point, as `[longitude, latitude]`.
 * @param key - The key to cache the result under.
 * @param signal - Cancels the request.
 * @throws `WalkingError` if the request fails or Mapbox returns an invalid
 *   route.
 * @throws `DOMException` named `AbortError` if `signal` is aborted.
 */
async function requestWalkingPath(
  origin: number[],
  destination: number[],
  key: string,
  signal: AbortSignal,
): Promise<WalkingRoute> {
  checkCancelled(signal);
  const cached = readCache(routeCache, key);
  if (cached) return cached;
  const data = await request<DirectionsResponse>(
    "directions/v5",
    [origin, destination],
    {
      geometries: "geojson",
      overview: "full",
    },
    signal,
  );
  let result: WalkingRoute;
  if (data?.code === "NoRoute") {
    result = { status: "unreachable" };
  } else if (data?.code === "NoSegment") {
    result = { status: "uncertain" };
  } else {
    const route = data?.routes?.[0];
    if (
      data?.code !== "Ok" ||
      !route ||
      !validMetric(route.distance) ||
      !validMetric(route.duration) ||
      route.geometry?.type !== "LineString" ||
      !Array.isArray(route.geometry.coordinates) ||
      route.geometry.coordinates.length < 2 ||
      !route.geometry.coordinates.every(validCoordinates) ||
      data.waypoints?.length !== 2 ||
      !data.waypoints.every(validWaypoint)
    ) {
      throw new WalkingError(
        "Mapbox returned an invalid walking route.",
        "invalidResponse",
      );
    }
    result = data.waypoints.some((point) => point.distance > MAX_SNAP_METERS)
      ? { status: "uncertain" }
      : {
          feature: {
            geometry: route.geometry,
            properties: {},
            type: "Feature",
          },
          meters: route.distance,
          seconds: route.duration,
          status: "ready",
        };
  }
  remember(routeCache, key, result);
  return result;
}

/**
 * Estimates the walking distance and time from an origin to each of several
 * stops, with the Mapbox Matrix API.
 *
 * Results from the last minute are reused. Other stops are requested in
 * batches of up to 24, one batch at a time. When Mapbox finds no route or no
 * walking network for a batch as a whole, that answer is reused only for the
 * same batch, because one stop can cause it for the others.
 *
 * @param origin - The start point, as `[longitude, latitude]`.
 * @param stops - The stops to walk to. Duplicates by `locid` are ignored.
 * @param signal - Cancels the requests.
 * @returns The estimate for each stop, by location ID.
 * @throws `WalkingError` if the origin or a stop is invalid, a request fails
 *   or Mapbox returns invalid data.
 * @throws `DOMException` named `AbortError` if `signal` is aborted.
 */
export async function getWalkingEstimates(
  origin: number[],
  stops: WalkingStop[],
  signal: AbortSignal,
): Promise<Map<number, WalkingEstimate>> {
  const unique = Array.from(
    new Map(stops.map((stop) => [stop.locid, stop])).values(),
  ).sort((a, b) => a.locid - b.locid);
  unique.forEach((stop) => validateInput(origin, stop));
  checkCancelled(signal);
  const estimates = new Map<number, WalkingEstimate>();
  const pending = unique.filter((stop) => {
    const cached = readCache(estimateCache, stopKey(origin, stop));
    if (!cached) return true;
    estimates.set(stop.locid, cached);
    return false;
  });
  for (let offset = 0; offset < pending.length; offset += 24) {
    checkCancelled(signal);
    const batch = pending.slice(offset, offset + 24);
    if (batch.length === 1) {
      const result = await getWalkingRoute(origin, batch[0], signal);
      const estimate: WalkingEstimate =
        result.status === "ready"
          ? { meters: result.meters, seconds: result.seconds, status: "ready" }
          : { status: result.status };
      estimates.set(batch[0].locid, estimate);
      remember(estimateCache, stopKey(origin, batch[0]), estimate);
      continue;
    }
    const batchKey = JSON.stringify(batch.map((stop) => stopKey(origin, stop)));
    const failedBatch = readCache(estimateCache, batchKey);
    if (failedBatch) {
      batch.forEach((stop) => estimates.set(stop.locid, failedBatch));
      continue;
    }
    const data = await request<MatrixResponse>(
      "directions-matrix/v1",
      [origin, ...batch.map((stop) => [stop.lng, stop.lat])],
      {
        annotations: "distance,duration",
        destinations: batch.map((_, index) => String(index + 1)).join(";"),
        sources: "0",
      },
      signal,
    );
    if (
      data?.code !== "Ok" ||
      data.distances?.length !== 1 ||
      data.durations?.length !== 1 ||
      !Array.isArray(data.distances[0]) ||
      !Array.isArray(data.durations[0]) ||
      data.distances[0].length !== batch.length ||
      data.durations[0].length !== batch.length ||
      data.sources?.length !== 1 ||
      !data.sources.every(validWaypoint) ||
      data.destinations?.length !== batch.length ||
      !data.destinations.every(validWaypoint)
    ) {
      if (data?.code === "NoRoute" || data?.code === "NoSegment") {
        const estimate: WalkingEstimate = {
          status: data.code === "NoRoute" ? "unreachable" : "uncertain",
        };
        batch.forEach((stop) => estimates.set(stop.locid, estimate));
        remember(estimateCache, batchKey, estimate);
        continue;
      }
      throw new WalkingError(
        "Mapbox returned invalid walking estimates.",
        "invalidResponse",
      );
    }
    batch.forEach((stop, index) => {
      const meters = data.distances[0][index];
      const seconds = data.durations[0][index];
      let estimate: WalkingEstimate;
      if (meters === null && seconds === null) {
        estimate = { status: "unreachable" };
      } else if (!validMetric(meters) || !validMetric(seconds)) {
        throw new WalkingError(
          "Mapbox returned an invalid walking distance or duration.",
          "invalidResponse",
        );
      } else if (
        data.sources[0].distance > MAX_SNAP_METERS ||
        data.destinations[index].distance > MAX_SNAP_METERS
      ) {
        estimate = { status: "uncertain" };
      } else {
        estimate = { meters, seconds, status: "ready" };
      }
      estimates.set(stop.locid, estimate);
      remember(estimateCache, stopKey(origin, stop), estimate);
    });
  }
  return estimates;
}
