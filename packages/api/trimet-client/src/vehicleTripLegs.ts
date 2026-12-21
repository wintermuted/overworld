import type { VehicleTrip } from "./vehicleTrip";

/**
 * How current a vehicle trip's progress is.
 *
 * - `live`: the progress is recent and still updating.
 * - `last-known`: the progress is from an earlier report and is no longer updating.
 * - `scheduled`: TriMet has no progress for the trip, so only the schedule is known.
 */
export type VehicleTripProgressMode = "live" | "last-known" | "scheduled";

/**
 * Splits a vehicle trip into legs between consecutive stops, for showing the trip's progress.
 *
 * A canceled stop is never passed or current. Only `live` mode marks a leg as current.
 *
 * @returns One leg for each stop after the first, in trip order. Each leg has:
 *   - `from` and `to`: the stops at each end;
 *   - `passed`: whether the vehicle has passed `to`;
 *   - `current`: whether the vehicle is on this leg now;
 *   - `status`: a label for the leg that suits `mode`, such as `Passed` or `Next scheduled leg`.
 */
export function vehicleTripLegs(
  trip: VehicleTrip,
  mode: VehicleTripProgressMode,
) {
  const next = trip.stops.findIndex(
    (stop) => !stop.passed && stop.status !== "canceled",
  );
  return trip.stops.slice(1).map((to, index) => ({
    from: trip.stops[index],
    to,
    passed: to.passed && to.status !== "canceled",
    current: index + 1 === next && mode === "live",
    status:
      to.status === "canceled"
        ? "Canceled stop"
        : to.passed
          ? mode === "live"
            ? "Passed"
            : mode === "last-known"
              ? "Passed (last report)"
              : "Scheduled past"
          : index + 1 === next
            ? mode === "live"
              ? "Current leg"
              : mode === "last-known"
                ? "Current at last report"
                : "Next scheduled leg"
            : "Upcoming",
  }));
}
