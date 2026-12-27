import { useEffect, useRef, useState } from "react";
import type { VehicleTripErrorCode, VehicleTripSnapshot } from "./vehicleTrip";
import { VehicleRequestError } from "./vehicles";

/**
 * Fetches the stop-by-stop progress of a trip for {@link useVehicleTrip}, such as a bound
 * `getVehicleTrip`. It should reject with a {@link VehicleRequestError} to control retries.
 */
export type VehicleTripRequest = (
  blockId: string,
  tripId: string,
  signal: AbortSignal,
) => Promise<VehicleTripSnapshot>;

/**
 * Returns the stop-by-stop progress of the trip a vehicle is running.
 *
 * Loads the trip again each time `updatedAt` changes, unless the tab is hidden. Each request times
 * out after 12 seconds. After a failure, requests are skipped for a backoff from 15 seconds up to
 * 2 minutes, or longer if the server asks; after a permanent failure they stop until `retry` is
 * called.
 *
 * @param blockId - The TriMet block ID of the vehicle.
 * @param tripId - The TriMet trip ID to show.
 * @param updatedAt - When the vehicle's position last updated, in epoch milliseconds. Nothing is
 *   loaded while it is `undefined` or `0`.
 * @param enabled - Whether to load the trip.
 * @param getVehicleTrip - Fetches the trip. A new function triggers a new request.
 * @returns The state for the current block and trip:
 *   - `key`: the `blockId:tripId` the state belongs to, once a request has started.
 *   - `data`: the latest snapshot, or `undefined` before the first success.
 *   - `receivedAt`: when `data` arrived, in epoch milliseconds.
 *   - `loading`: whether a request for this block and trip is in progress or about to start.
 *     `false` while requests are skipped, such as while `enabled` is `false`, even if nothing
 *     has loaded yet.
 *   - `errorCode`: why the latest request failed, if it did. Map it to text for the user.
 *   - `retry`: clears any backoff and requests the trip again.
 */
export function useVehicleTrip(
  blockId: string,
  tripId: string,
  updatedAt: number | undefined,
  enabled: boolean,
  getVehicleTrip: VehicleTripRequest,
) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    key?: string;
    data?: VehicleTripSnapshot;
    receivedAt?: number;
    loading: boolean;
    errorCode?: VehicleTripErrorCode;
  }>({ loading: true });
  const key = `${blockId}:${tripId}`;
  const failure = useRef({ key, count: 0, until: 0, permanent: false });

  useEffect(() => {
    if (failure.current.key !== key)
      failure.current = { key, count: 0, until: 0, permanent: false };
    if (
      !enabled ||
      document.hidden ||
      !updatedAt ||
      failure.current.permanent ||
      failure.current.until > Date.now()
    )
      return;
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12000);
    setState((previous) => ({
      ...(previous.key === key ? previous : {}),
      key,
      loading: true,
      errorCode: undefined,
    }));
    void getVehicleTrip(blockId, tripId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        failure.current = { key, count: 0, until: 0, permanent: false };
        setState({ key, data, receivedAt: Date.now(), loading: false });
      })
      .catch((error) => {
        if (controller.signal.aborted && !timedOut) return;
        const count = failure.current.count + 1;
        const retryAfter =
          error instanceof VehicleRequestError ? error.retryAfterMs : 0;
        failure.current = {
          key,
          count,
          until:
            Date.now() +
            Math.max(Math.min(15000 * 2 ** (count - 1), 120000), retryAfter),
          permanent: error instanceof VehicleRequestError && error.permanent,
        };
        setState((previous) => ({
          ...previous,
          key,
          loading: false,
          errorCode: timedOut ? "timedOut" : "failed",
        }));
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [key, blockId, tripId, updatedAt, enabled, attempt, getVehicleTrip]);

  const current: typeof state =
    state.key === key
      ? state
      : { loading: enabled && Boolean(updatedAt) && !document.hidden };
  return {
    ...current,
    // A request stops when `enabled` turns false or `updatedAt` is cleared, and none starts again.
    loading: current.loading && enabled && Boolean(updatedAt),
    retry() {
      failure.current = { key, count: 0, until: 0, permanent: false };
      setAttempt((value) => value + 1);
    },
  };
}
