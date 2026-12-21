import { vehicleFixtureData } from "./fixture/vehicles";
import type {
  VehicleBounds,
  VehiclePosition,
  VehicleSnapshot,
} from "./interfaces/vehicles";
import type { TrimetClientOptions } from "./options";
import { normalizeRouteColor } from "./routeColor";

/**
 * Why a vehicle position or trip progress request failed:
 *
 * - `invalidInput`: the map bounds, block ID or trip ID isn't valid.
 * - `rateLimited`: TriMet's request limit was reached (HTTP 429).
 * - `rejected`: TriMet refused the request, such as for the app ID (other 4xx statuses).
 * - `unavailable`: TriMet didn't answer successfully (5xx statuses and 408).
 * - `agencyError`: TriMet answered with an error instead of data.
 * - `invalidResponse`: TriMet's data can't be read.
 * - `notReported`: TriMet no longer reports the vehicle's block.
 */
export type VehicleErrorCode =
  | "invalidInput"
  | "rateLimited"
  | "rejected"
  | "unavailable"
  | "agencyError"
  | "invalidResponse"
  | "notReported";

/**
 * An error from a vehicle position or trip progress request, with why it failed and how the
 * caller should retry. The message is English for logs.
 */
export class VehicleRequestError extends Error {
  /**
   * Creates a vehicle request error.
   *
   * @param message - The English message, for logs.
   * @param code - Why the request failed.
   * @param permanent - Whether retrying the same request can't succeed, such as for a client error
   *   or invalid input. Defaults to `false`.
   * @param retryAfterMs - The least time to wait before retrying, in milliseconds. Defaults to `0`.
   */
  constructor(
    message: string,
    public readonly code: VehicleErrorCode,
    public readonly permanent = false,
    public readonly retryAfterMs = 0,
  ) {
    super(message);
    this.name = "VehicleRequestError";
    Object.setPrototypeOf(this, VehicleRequestError.prototype);
  }
}

/** Returns whether a value is a plain object, excluding `null` and arrays. */
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Returns whether a value is a finite number. */
function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Parses and validates a TriMet `v2/vehicles` JSON response.
 *
 * Vehicle reports with a missing ID, unknown type, out-of-range coordinates, or invalid report
 * or expiry times are skipped and counted in `rejected`. When a vehicle is reported more than
 * once, the newest report is kept.
 *
 * @throws `VehicleRequestError` if the response isn't a valid result set, reports an error, or has
 *   no valid query time.
 */
export function parseVehicleSnapshot(value: unknown): VehicleSnapshot {
  const result = record(value) && value.resultSet;
  if (!record(result))
    throw new VehicleRequestError(
      "TriMet returned an invalid vehicle response.",
      "invalidResponse",
    );
  if (result.error || result.errorMessage) {
    throw new VehicleRequestError(
      "TriMet could not provide vehicle positions.",
      "agencyError",
    );
  }
  if (
    !finite(result.queryTime) ||
    result.queryTime <= 0 ||
    (result.vehicle !== undefined && !Array.isArray(result.vehicle))
  ) {
    throw new VehicleRequestError(
      "TriMet returned an invalid vehicle snapshot.",
      "invalidResponse",
    );
  }
  const vehicles = new Map<string, VehiclePosition>();
  let rejected = 0;
  // TriMet omits the vehicle property entirely for an empty viewport.
  const entries = Array.isArray(result.vehicle) ? result.vehicle : [];
  for (const raw of entries) {
    if (
      !record(raw) ||
      !(
        (typeof raw.vehicleID === "string" && raw.vehicleID.trim()) ||
        (finite(raw.vehicleID) && Number.isInteger(raw.vehicleID))
      ) ||
      (raw.type !== "bus" && raw.type !== "rail") ||
      !finite(raw.longitude) ||
      Math.abs(raw.longitude) > 180 ||
      !finite(raw.latitude) ||
      Math.abs(raw.latitude) > 90 ||
      !finite(raw.time) ||
      raw.time <= 0 ||
      raw.time > result.queryTime + 5000 ||
      !finite(raw.expires) ||
      raw.expires < raw.time
    ) {
      rejected += 1;
      continue;
    }
    const vehicle: VehiclePosition = {
      id: String(raw.vehicleID).trim(),
      type: raw.type,
      longitude: raw.longitude,
      latitude: raw.latitude,
      time: raw.time,
      expires: raw.expires,
      bearing:
        finite(raw.bearing) && raw.bearing >= 0 && raw.bearing < 360
          ? raw.bearing
          : undefined,
      routeNumber:
        finite(raw.routeNumber) && raw.routeNumber > 0
          ? raw.routeNumber
          : undefined,
      direction:
        finite(raw.direction) &&
        Number.isInteger(raw.direction) &&
        raw.direction >= 0
          ? raw.direction
          : undefined,
      tripId:
        typeof raw.tripID === "string"
          ? raw.tripID.trim() || undefined
          : finite(raw.tripID)
            ? String(raw.tripID)
            : undefined,
      blockId:
        typeof raw.blockID === "string"
          ? raw.blockID.trim() || undefined
          : finite(raw.blockID)
            ? String(raw.blockID)
            : undefined,
      destination:
        typeof raw.signMessageLong === "string"
          ? raw.signMessageLong
          : typeof raw.signMessage === "string"
            ? raw.signMessage
            : undefined,
      color: normalizeRouteColor(raw.routeColor),
    };
    const previous = vehicles.get(vehicle.id);
    if (!previous || previous.time < vehicle.time)
      vehicles.set(vehicle.id, vehicle);
  }
  return {
    queryTime: result.queryTime,
    vehicles: Array.from(vehicles.values()),
    rejected,
  };
}

/**
 * Fetches the in-service vehicles inside map bounds, or a single vehicle, from TriMet.
 *
 * Makes a network request to `v2/vehicles`, leaving out stale and non-revenue vehicles. With
 * `useFixtures` set in the options, returns fixture data without a request.
 *
 * @param bounds - The area as `[west, south, east, north]` in decimal degrees. May be `undefined`
 *   when `vehicleId` is given.
 * @param signal - Cancels the request when aborted. When left out, it can't be canceled.
 * @param vehicleId - The ID of a single vehicle to fetch. When left out, fetches by `bounds`.
 * @returns A promise for the parsed snapshot.
 * @throws `VehicleRequestError` (permanent) if `bounds` are invalid, or missing without a
 *   vehicle ID.
 * @throws `DOMException` named `AbortError` if `signal` is already aborted.
 */
export async function getVehicles(
  bounds: VehicleBounds | undefined,
  { baseUrl, appId, useFixtures }: TrimetClientOptions,
  signal?: AbortSignal,
  vehicleId?: string,
): Promise<VehicleSnapshot> {
  const [west, south, east, north] = bounds || [];
  if (
    (!bounds && !vehicleId) ||
    (bounds &&
      (!bounds.every(finite) ||
        west < -180 ||
        east > 180 ||
        south < -90 ||
        north > 90 ||
        west >= east ||
        south >= north))
  ) {
    throw new VehicleRequestError(
      "The map bounds are not valid for vehicle lookup.",
      "invalidInput",
      true,
    );
  }
  if (signal?.aborted)
    throw new DOMException("Vehicle lookup cancelled.", "AbortError");
  if (useFixtures) {
    const snapshot = vehicleFixtureData(bounds || [-180, -90, 180, 90]);
    return vehicleId
      ? {
          ...snapshot,
          vehicles: snapshot.vehicles.filter(
            (vehicle) => vehicle.id === vehicleId,
          ),
        }
      : snapshot;
  }

  const url = new URL("v2/vehicles", baseUrl);
  url.searchParams.set("appID", appId);
  if (vehicleId) url.searchParams.set("ids", vehicleId);
  else url.searchParams.set("bbox", bounds.join(","));
  url.searchParams.set("onRouteOnly", "true");
  url.searchParams.set("showNonRevenue", "false");
  url.searchParams.set("showStale", "false");
  return parseVehicleSnapshot(await requestVehicleData(url, signal));
}

/**
 * Fetches JSON from a TriMet vehicle API URL.
 *
 * @returns A promise for the parsed JSON body.
 * @throws `VehicleRequestError` if the HTTP response is not successful. Its code is `rateLimited`
 *   for 429, `rejected` (and permanent) for other 4xx statuses except 408, and `unavailable`
 *   otherwise. `retryAfterMs` comes from any `Retry-After` header.
 */
export async function requestVehicleData(
  url: URL,
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await fetch(url.toString(), { signal });
  if (!response.ok) {
    const retry = response.headers.get("Retry-After");
    const retryAfterMs =
      retry === null
        ? 0
        : /^\d+$/.test(retry.trim())
          ? Number(retry) * 1000
          : Math.max(0, Date.parse(retry) - Date.now());
    const permanent =
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 408 &&
      response.status !== 429;
    throw new VehicleRequestError(
      `Vehicle lookup failed (HTTP ${response.status}).`,
      response.status === 429
        ? "rateLimited"
        : permanent
          ? "rejected"
          : "unavailable",
      permanent,
      Number.isFinite(retryAfterMs) ? retryAfterMs : 0,
    );
  }
  return response.json();
}
