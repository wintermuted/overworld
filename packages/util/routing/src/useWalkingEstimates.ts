import { useEffect, useState } from "react";
import {
  getWalkingEstimates,
  WalkingEstimate,
  WalkingErrorCode,
  walkingErrorCode,
  WalkingStop,
} from "./walking";

/**
 * A stop to estimate the walk to. Stops without a valid `locid` make the
 * estimates fail.
 */
export type WalkingEstimateInput = Pick<WalkingStop, "lat" | "lng"> & {
  locid?: number;
};
/** A function with the same signature as {@link getWalkingEstimates}. */
export type WalkingEstimateRequest = typeof getWalkingEstimates;

/** The walking estimates for one origin and set of stops. */
interface State {
  /** The origin and stops the estimates are for, as JSON. */
  key: string;
  /**
   * Where loading is:
   *
   * - `off`: estimates are turned off.
   * - `loading`: estimates are being requested.
   * - `ready`: `estimates` holds the results.
   * - `error`: loading failed and `errorCode` says why.
   */
  status: "off" | "loading" | "ready" | "error";
  /** The estimate for each stop, by location ID. */
  estimates: Map<number, WalkingEstimate>;
  /** Why loading failed. Map it to text for the user. */
  errorCode?: WalkingErrorCode;
}

/**
 * Returns walking estimates from an origin to each of several stops, loading
 * them again when the origin or stops change.
 *
 * @param origin - The start point, as `[longitude, latitude]`.
 * @param stops - The stops to estimate the walk to.
 * @param enabled - Whether to load estimates. When `false`, the status is
 *   `off` and nothing is requested.
 * @param requestEstimates - Loads the estimates. Defaults to
 *   {@link getWalkingEstimates}.
 * @returns An object with:
 *   - `status`: `off`, `loading`, `ready` or `error`;
 *   - `estimates`: the estimate for each stop, by location ID, once `ready`;
 *   - `errorCode`: why loading failed, when the status is `error`;
 *   - `key`: the origin and stops the result is for, as JSON;
 *   - `refresh()`: loads the estimates again.
 */
export function useWalkingEstimates(
  origin: number[],
  stops: WalkingEstimateInput[],
  enabled: boolean,
  requestEstimates: WalkingEstimateRequest = getWalkingEstimates,
) {
  const key = JSON.stringify({
    origin: origin?.slice(0, 2),
    stops: stops.map(({ lat, lng, locid }) => ({ lat, lng, locid })),
  });
  const [state, setState] = useState<State>({
    estimates: new Map(),
    key,
    status: "off",
  });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState({ estimates: new Map(), key, status: "off" });
      return;
    }
    const input: {
      origin: number[];
      stops: WalkingEstimateInput[];
    } = JSON.parse(key);
    const validStops: WalkingStop[] = [];
    for (const stop of input.stops) {
      if (
        typeof stop.locid !== "number" ||
        !Number.isSafeInteger(stop.locid) ||
        stop.locid <= 0
      ) {
        setState({
          errorCode: "invalidInput",
          estimates: new Map(),
          key,
          status: "error",
        });
        return;
      }
      validStops.push({ lat: stop.lat, lng: stop.lng, locid: stop.locid });
    }
    const request = new AbortController();
    setState({ estimates: new Map(), key, status: "loading" });
    requestEstimates(input.origin, validStops, request.signal)
      .then((estimates) => {
        if (!request.signal.aborted)
          setState({ estimates, key, status: "ready" });
      })
      .catch((error) => {
        if (!request.signal.aborted)
          setState({
            errorCode: walkingErrorCode(error),
            estimates: new Map(),
            key,
            status: "error",
          });
      });
    return () => request.abort();
  }, [enabled, key, retry, requestEstimates]);

  const current: State =
    enabled && state.key === key
      ? state
      : {
          estimates: new Map<number, WalkingEstimate>(),
          key,
          status: enabled ? "loading" : "off",
        };
  return { ...current, refresh: () => setRetry((value) => value + 1) };
}
