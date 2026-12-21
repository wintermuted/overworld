import type { TrimetClientOptions } from "./options";
import { requestVehicleData, VehicleRequestError } from "./vehicles";

/**
 * Why the latest trip progress request failed: `timedOut` if it took longer than 12 seconds, or
 * `failed` for anything else.
 */
export type VehicleTripErrorCode = "timedOut" | "failed";

/** A passenger stop on a vehicle's trip, with whether the vehicle has passed it. */
export interface VehicleTripStop {
  /** The TriMet stop ID. */
  id: string;
  /** The stop's position in the trip; stops are sorted by it. */
  sequence: number;
  /** The stop's name, or `undefined` when TriMet doesn't name it. */
  name?: string;
  /** Whether the vehicle has passed the stop. */
  passed: boolean;
  /** TriMet's status for the stop, or `"unknown"` when it gives none. */
  status: string;
  /** The scheduled arrival (or else departure) time in epoch milliseconds, if known. */
  scheduled?: number;
  /** The live estimated arrival (or else departure) time in epoch milliseconds, if estimated. */
  estimated?: number;
}

/** The stops of the trip a vehicle is running. */
export interface VehicleTrip {
  /** The TriMet trip ID. */
  tripId: string;
  /** The destination shown for the trip. `undefined` when TriMet doesn't report one. */
  destination?: string;
  /** The passenger stops, in trip order. */
  stops: VehicleTripStop[];
  /** Whether TriMet reports how far along the trip the vehicle is. */
  progressAvailable: boolean;
}

/** The progress of a trip at a moment in time. */
export interface VehicleTripSnapshot {
  /** When TriMet produced the data, in epoch milliseconds. */
  queryTime: number;
  /** The trip. `undefined` when the vehicle's block no longer includes the trip. */
  trip?: VehicleTrip;
  /** Whether some stop names were missing. */
  partial: boolean;
}

/** Returns whether a value is a plain object, excluding `null` and arrays. */
function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Returns an ID as a trimmed string, or `undefined` if it isn't a non-blank string or number. */
function identifier(value: unknown): string | undefined {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : undefined;
}

/** Returns a value if it is a positive finite number, otherwise `undefined`. */
function timestamp(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : undefined;
}

/**
 * Parses the progress of one trip from a TriMet `v2/blockStatus` JSON response.
 *
 * Stops that passengers can't use are left out.
 *
 * @param value - The parsed JSON response.
 * @param blockId - The block ID to find in the response.
 * @param tripId - The trip ID to find in the block.
 * @returns The snapshot. Its `trip` is `undefined` if the block doesn't include the trip.
 * @throws `VehicleRequestError` with code `notReported` if the response doesn't include the
 *   block, or `invalidResponse` if it's invalid or the trip's stops are missing, malformed or have
 *   duplicate sequence numbers.
 */
export function parseVehicleTrip(
  value: unknown,
  blockId: string,
  tripId: string,
): VehicleTripSnapshot {
  const result = object(value) && value.resultSet;
  const queryTime = object(result) ? timestamp(result.queryTime) : undefined;
  if (
    !object(result) ||
    !queryTime ||
    result.error ||
    result.errorMessage ||
    !Array.isArray(result.blockStatus)
  ) {
    throw new VehicleRequestError(
      "TriMet returned invalid trip progress.",
      "invalidResponse",
    );
  }
  const block = result.blockStatus.find(
    (entry) => object(entry) && identifier(entry.blockID) === blockId,
  );
  if (!block)
    throw new VehicleRequestError(
      "The selected vehicle block is no longer reported.",
      "notReported",
    );
  if (!Array.isArray(block.trip))
    throw new VehicleRequestError(
      "Trip stops are unavailable.",
      "invalidResponse",
    );
  const raw = block.trip.find(
    (entry) => object(entry) && identifier(entry.tripID) === tripId,
  );
  if (!raw) return { queryTime, partial: false };
  if (!Array.isArray(raw.stop))
    throw new VehicleRequestError(
      "Trip stops are unavailable.",
      "invalidResponse",
    );
  const names = new Map<string, string>();
  for (const location of Array.isArray(result.location)
    ? result.location
    : []) {
    if (object(location) && typeof location.desc === "string") {
      const id = identifier(location.locid ?? location.id);
      if (id) names.set(id, location.desc);
    }
  }
  const stops: VehicleTripStop[] = [];
  const sequences = new Set<number>();
  let partial = false;
  for (const stop of raw.stop) {
    if (!object(stop))
      throw new VehicleRequestError(
        "A trip stop is malformed.",
        "invalidResponse",
      );
    if (stop.passengerAccessible === false) continue;
    const id = identifier(stop.locid);
    if (
      !id ||
      typeof stop.stopSequence !== "number" ||
      !Number.isInteger(stop.stopSequence) ||
      typeof stop.isPassed !== "boolean" ||
      sequences.has(stop.stopSequence)
    ) {
      throw new VehicleRequestError(
        "Trip stop order or progress is invalid.",
        "invalidResponse",
      );
    }
    sequences.add(stop.stopSequence);
    if (!names.has(id)) partial = true;
    stops.push({
      id,
      sequence: stop.stopSequence,
      name: names.get(id) || undefined,
      passed: stop.isPassed,
      status: typeof stop.status === "string" ? stop.status : "unknown",
      scheduled: timestamp(stop.aimedArrival) ?? timestamp(stop.aimedDeparture),
      estimated:
        stop.estimated === true
          ? (timestamp(stop.adjustedArrival) ??
            timestamp(stop.adjustedDeparture))
          : undefined,
    });
  }
  return {
    queryTime,
    partial,
    trip: {
      tripId,
      destination:
        typeof raw.destination === "string" ? raw.destination : undefined,
      progressAvailable:
        typeof raw.progressFeet === "number" &&
        Number.isFinite(raw.progressFeet),
      stops: stops.sort((a, b) => a.sequence - b.sequence),
    },
  };
}

/**
 * Fetches the stop-by-stop progress of a trip from TriMet.
 *
 * Makes a network request to `v2/blockStatus`. With `useFixtures` set in the options, returns a
 * three-stop example trip without a request.
 *
 * @param blockId - The TriMet block ID of the vehicle running the trip.
 * @param tripId - The TriMet trip ID.
 * @param signal - Cancels the request when aborted. When left out, it can't be canceled.
 * @returns A promise for the parsed snapshot. See {@link parseVehicleTrip}.
 * @throws `VehicleRequestError` (permanent, `invalidInput`) if `blockId` or `tripId` is blank.
 */
export async function getVehicleTrip(
  blockId: string,
  tripId: string,
  { baseUrl, appId, useFixtures }: TrimetClientOptions,
  signal?: AbortSignal,
): Promise<VehicleTripSnapshot> {
  if (!blockId.trim() || !tripId.trim()) {
    throw new VehicleRequestError(
      "Trip and block IDs are required for tracking.",
      "invalidInput",
      true,
    );
  }
  if (useFixtures) {
    const now = Date.now();
    return {
      queryTime: now,
      partial: false,
      trip: {
        tripId,
        destination: "Example destination",
        progressAvailable: true,
        stops: [0, 1, 2].map((index) => ({
          id: String(index + 1),
          sequence: index + 1,
          name: `Example stop ${index + 1}`,
          passed: index === 0,
          status: "normal",
          scheduled: now + index * 60000,
        })),
      },
    };
  }
  const url = new URL("v2/blockStatus", baseUrl);
  url.searchParams.set("appID", appId);
  url.searchParams.set("blockID", blockId);
  url.searchParams.set("showRoutes", "false");
  url.searchParams.set("showStops", "true");
  return parseVehicleTrip(
    await requestVehicleData(url, signal),
    blockId,
    tripId,
  );
}
