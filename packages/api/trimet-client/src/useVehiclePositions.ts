import { vehicleIsFresh } from "./vehicleFreshness";
import { useEffect, useRef, useState } from "react";
import { VehicleRequestError } from "./vehicles";
import type {
  VehicleBounds,
  VehiclePosition,
  VehicleSnapshot,
} from "./interfaces/vehicles";

const POLL_MS = 15000;

/**
 * Something to tell the user about a vehicle feed, beyond its status:
 *
 * - `expired`: some positions expired, and the feed is waiting for fresh reports.
 * - `rejected`: some vehicle reports couldn't be shown.
 * - `noRecentReport`: some vehicles have no recent position report.
 * - `accessUnavailable`: a permanent failure stopped updates until `retry` is called.
 * - `timedOut`: the latest request timed out, and it will retry.
 * - `unavailable`: the latest request failed, and it will retry.
 * - `paused`: updates are paused while the tab is hidden.
 */
export type VehicleFeedMessageCode =
  | "expired"
  | "rejected"
  | "noRecentReport"
  | "accessUnavailable"
  | "timedOut"
  | "unavailable"
  | "paused";

/** The live vehicle positions shown on a map, and the state of the feed that supplies them. */
export interface VehicleFeed {
  /** The vehicles with fresh positions. Expired positions are removed as time passes. */
  vehicles: VehiclePosition[];
  /**
   * The state of the feed.
   *
   * - `loading`: waiting for the first response, or after resuming.
   * - `current`: the latest response had vehicles and nothing was rejected or expired.
   * - `empty`: the latest response had no vehicles.
   * - `delayed`: some reports were rejected or some positions expired.
   * - `error`: the latest request failed. Positions from earlier responses may still show.
   * - `paused`: updates are paused because the tab is hidden.
   */
  status: "loading" | "current" | "empty" | "delayed" | "error" | "paused";
  /** When the latest response arrived, in epoch milliseconds. `undefined` before the first one. */
  updatedAt?: number;
  /** The number of vehicle reports in the latest response that couldn't be shown. */
  rejected: number;
  /**
   * What to tell the user about the feed's state. Map it to text for the user. `undefined` when
   * there is nothing to say.
   */
  messageCode?: VehicleFeedMessageCode;
}

/** The map view that {@link useVehiclePositions} loads vehicles for. */
export interface VehicleViewport {
  /** Returns the visible area as `[west, south, east, north]` in decimal degrees. */
  getBounds(): VehicleBounds;
  /** Calls `listener` after the view moves, and returns a function that unsubscribes it. */
  subscribeMove(listener: () => void): () => void;
  /** Calls `listener` when the map is removed, and returns a function that unsubscribes it. */
  subscribeRemove(listener: () => void): () => void;
}

/**
 * Fetches vehicle positions for {@link useVehiclePositions}, such as a bound `getVehicles`.
 *
 * Called with the map bounds, or with `undefined` bounds and a `vehicleId` to fetch one vehicle.
 * It should reject with a {@link VehicleRequestError} to control retries.
 */
export type VehiclePositionRequest = (
  bounds: VehicleBounds | undefined,
  signal: AbortSignal,
  vehicleId?: string,
) => Promise<VehicleSnapshot>;

/**
 * Returns live vehicle positions for a map view, polling every 15 seconds.
 *
 * Requests again 250 ms after the view moves, and pauses while the tab is hidden. Each request
 * times out after 20 seconds. After a failure it retries with exponential backoff from 15 seconds
 * up to 2 minutes, or later if the server asks; permanent failures stop polling until `retry` is
 * called. Positions that go stale are removed every second. Stops when the map is removed.
 *
 * @param viewport - The map view. When `undefined`, the feed is reset and nothing is requested.
 * @param enabled - Whether to load vehicles. When `false`, the feed is reset.
 * @param getVehicles - Fetches the positions. Pass a stable function: a new one restarts the feed.
 * @param vehicleId - The ID of a single vehicle to follow. When set, map moves are ignored and the
 *   vehicle's last known position from the same viewport is shown while it reloads. When left out,
 *   every vehicle in the view is loaded.
 * @returns The {@link VehicleFeed} fields, and `retry`, which restarts the feed after a failure.
 */
export function useVehiclePositions(
  viewport: VehicleViewport | undefined,
  enabled: boolean,
  getVehicles: VehiclePositionRequest,
  vehicleId?: string,
) {
  const [feed, setFeed] = useState<VehicleFeed>({
    vehicles: [],
    rejected: 0,
    status: "loading",
  });
  const [attempt, setAttempt] = useState(0);
  const lastReport = useRef<{
    viewport: VehicleViewport;
    feed: VehicleFeed;
    clock: { server: number; received: number };
  }>(undefined);

  useEffect(() => {
    if (!viewport || !enabled) {
      lastReport.current = undefined;
      setFeed({ vehicles: [], rejected: 0, status: "loading" });
      return;
    }
    let disposed = false;
    let generation = 0;
    let failures = 0;
    let retryNotBefore = 0;
    let permanentFailure = false;
    let nextRequest: ReturnType<typeof setTimeout>;
    let timeout: ReturnType<typeof setTimeout>;
    let controller: AbortController | undefined;
    let clock = { server: Date.now(), received: Date.now() };
    let current: VehicleFeed = { vehicles: [], rejected: 0, status: "loading" };
    const cached = lastReport.current;
    if (vehicleId && cached?.viewport === viewport) {
      clock = cached.clock;
      const now = clock.server + Date.now() - clock.received;
      const vehicles = cached.feed.vehicles.filter(
        (vehicle) => vehicle.id === vehicleId && vehicleIsFresh(vehicle, now),
      );
      if (vehicles.length)
        current = {
          ...cached.feed,
          vehicles,
          status: "loading",
          messageCode: undefined,
        };
    }

    function publish(next: VehicleFeed) {
      current = next;
      if (!disposed) {
        lastReport.current = { viewport, feed: next, clock };
        setFeed(next);
      }
    }

    function cancel() {
      generation += 1;
      controller?.abort();
      clearTimeout(timeout);
      clearTimeout(nextRequest);
    }

    function schedule(delay: number) {
      clearTimeout(nextRequest);
      if (!disposed && !document.hidden && !permanentFailure) {
        nextRequest = setTimeout(
          refresh,
          Math.max(delay, retryNotBefore - Date.now()),
        );
      }
    }

    function expire() {
      const now = clock.server + Date.now() - clock.received;
      const vehicles = current.vehicles.filter((vehicle) =>
        vehicleIsFresh(vehicle, now),
      );
      if (vehicles.length !== current.vehicles.length) {
        publish({
          ...current,
          vehicles,
          status: current.status === "current" ? "delayed" : current.status,
          messageCode: "expired",
        });
      }
    }

    async function refresh() {
      if (disposed || document.hidden || permanentFailure) return;
      cancel();
      const request = generation;
      controller = new AbortController();
      const signal = controller.signal;
      let timedOut = false;
      timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 20000);
      try {
        const snapshot = await getVehicles(
          vehicleId ? undefined : viewport.getBounds(),
          signal,
          vehicleId,
        );
        if (disposed || signal.aborted || generation !== request) return;
        const previous = new Map(
          current.vehicles.map((vehicle) => [vehicle.id, vehicle]),
        );
        clock = { server: snapshot.queryTime, received: Date.now() };
        let expired = 0;
        const vehicles = snapshot.vehicles
          .map((vehicle) => {
            const cached = previous.get(vehicle.id);
            return cached && cached.time > vehicle.time ? cached : vehicle;
          })
          .filter((vehicle) => {
            if (vehicleIsFresh(vehicle, snapshot.queryTime)) return true;
            expired += 1;
            return false;
          });
        failures = 0;
        retryNotBefore = 0;
        publish({
          vehicles,
          rejected: snapshot.rejected,
          updatedAt: Date.now(),
          status:
            expired || snapshot.rejected
              ? "delayed"
              : vehicles.length
                ? "current"
                : "empty",
          messageCode: snapshot.rejected
            ? "rejected"
            : expired
              ? "noRecentReport"
              : undefined,
        });
        schedule(POLL_MS);
      } catch (error) {
        if (disposed || generation !== request || (signal.aborted && !timedOut))
          return;
        failures += 1;
        permanentFailure =
          error instanceof VehicleRequestError && error.permanent;
        const retryAfter =
          error instanceof VehicleRequestError ? error.retryAfterMs : 0;
        const delay = Math.max(
          Math.min(POLL_MS * 2 ** (failures - 1), 120000),
          retryAfter,
        );
        retryNotBefore = Date.now() + delay;
        expire();
        publish({
          ...current,
          status: "error",
          messageCode: permanentFailure
            ? "accessUnavailable"
            : timedOut
              ? "timedOut"
              : "unavailable",
        });
        if (!permanentFailure) schedule(delay);
      } finally {
        if (generation === request) clearTimeout(timeout);
      }
    }

    function viewportChanged() {
      cancel();
      expire();
      schedule(250);
    }

    function visibilityChanged() {
      cancel();
      expire();
      if (document.hidden) {
        publish({ ...current, status: "paused", messageCode: "paused" });
      } else {
        publish({
          ...current,
          status: permanentFailure ? "error" : "loading",
          messageCode: undefined,
        });
        schedule(0);
      }
    }

    function dispose() {
      disposed = true;
      cancel();
      clearInterval(expiryTimer);
      unsubscribeMove?.();
      unsubscribeRemove();
      document.removeEventListener("visibilitychange", visibilityChanged);
    }

    publish(current);
    const expiryTimer = setInterval(expire, 1000);
    const unsubscribeMove = vehicleId
      ? undefined
      : viewport.subscribeMove(viewportChanged);
    const unsubscribeRemove = viewport.subscribeRemove(dispose);
    document.addEventListener("visibilitychange", visibilityChanged);
    if (document.hidden) visibilityChanged();
    else void refresh();
    return dispose;
  }, [viewport, enabled, attempt, vehicleId, getVehicles]);

  return { ...feed, retry: () => setAttempt((value) => value + 1) };
}
