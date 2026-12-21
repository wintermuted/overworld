import type { Arrival } from "./interfaces/arrivals";

/** A time a vehicle reaches a stop, with whether it is a live estimate or the schedule. */
export interface StopTime {
  /** The time, in epoch milliseconds. */
  at: number;
  /** Whether the time comes from live tracking (`Estimated`) or the timetable (`Scheduled`). */
  kind: "Estimated" | "Scheduled";
}

/** A trip between two stops on the same route and direction. */
export interface TripTime {
  /** The ID of the departure arrival record. */
  id: string;
  /** The TriMet trip ID. `undefined` when TriMet doesn't report one. */
  tripId?: string;
  /** When the vehicle leaves the origin stop. */
  departure: StopTime;
  /** When the vehicle reaches the destination stop. `undefined` when no match is known. */
  arrival?: StopTime;
  /** The time between departure and arrival, in milliseconds. `undefined` without an arrival. */
  durationMs?: number;
}

/**
 * Returns the best known time for an arrival: the estimate if there is one, else the schedule.
 *
 * @returns The time, or `undefined` if the arrival's status is neither `estimated` nor `scheduled`
 *   (for example, canceled) or it has no valid time.
 */
export function reportedTime(arrival: Arrival): StopTime | undefined {
  if (arrival.status !== "estimated" && arrival.status !== "scheduled") {
    return undefined;
  }
  if (
    arrival.status === "estimated" &&
    Number.isFinite(arrival.estimated) &&
    arrival.estimated > 0
  ) {
    return { at: arrival.estimated, kind: "Estimated" };
  }
  if (Number.isFinite(arrival.scheduled) && arrival.scheduled > 0) {
    return { at: arrival.scheduled, kind: "Scheduled" };
  }
  return undefined;
}

/**
 * Finds when the vehicle making a departure reaches another stop on the same trip.
 *
 * @param origin - The departure. It must have a trip ID and a reported time.
 * @param arrivals - The arrivals to search, usually for several stops on the route.
 * @param stopId - The TriMet stop ID of the destination.
 * @returns The earliest time at `stopId` for the same trip, route and direction that is not before
 *   the departure, or `undefined` if there is none.
 */
export function getMatchingStopTime(
  origin: Arrival,
  arrivals: Arrival[],
  stopId: number,
): StopTime | undefined {
  const departure = reportedTime(origin);
  if (!departure || !origin.tripID) return undefined;
  return arrivals
    .filter(
      (candidate) =>
        candidate.locid === stopId &&
        candidate.tripID === origin.tripID &&
        candidate.route === origin.route &&
        candidate.dir === origin.dir,
    )
    .map(reportedTime)
    .filter((time): time is StopTime => !!time && time.at >= departure.at)
    .sort((a, b) => a.at - b.at)[0];
}

/**
 * Lists upcoming trips from one stop to another on a route and direction.
 *
 * Departures that are in the past, at drop-off-only stops or without a reported time are skipped.
 *
 * @param arrivals - The arrivals for both stops, and possibly others.
 * @param routeId - The TriMet route number.
 * @param direction - The TriMet direction of travel, `0` or `1`.
 * @param from - The stop ID of the origin.
 * @param to - The stop ID of the destination.
 * @param now - The current time, in epoch milliseconds.
 * @returns The trips sorted by departure time. A trip has no `arrival` when its time at `to` is
 *   unknown, including when the departure has no trip ID.
 */
export function getTripTimes(
  arrivals: Arrival[],
  routeId: number,
  direction: number,
  from: number,
  to: number,
  now: number,
): TripTime[] {
  const routeArrivals = arrivals.filter(
    (arrival) => arrival.route === routeId && arrival.dir === direction,
  );
  const trips: TripTime[] = [];
  routeArrivals.forEach((origin) => {
    if (origin.locid !== from || origin.dropOffOnly) {
      return;
    }
    const departure = reportedTime(origin);
    if (!departure || departure.at < now) {
      return;
    }
    const arrival = getMatchingStopTime(origin, routeArrivals, to);
    trips.push({
      id: origin.id,
      tripId: origin.tripID,
      departure,
      arrival,
      durationMs: arrival ? arrival.at - departure.at : undefined,
    });
  });
  return trips.sort((a, b) => a.departure.at - b.departure.at);
}
