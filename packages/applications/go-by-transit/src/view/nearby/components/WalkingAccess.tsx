import { Button } from "@wintermuted/ui-react";
import { Feature, LineString } from "geojson";
import React, { useEffect, useState } from "react";
import {
  getWalkingRoute,
  WalkingRoute,
  WalkingStop,
} from "../../../api/mapbox/walking";
import { getNormalizedDistanceString } from "../util/turfUtils";
import { WalkingDistance } from "./common/WalkingDistance";

/** Props for {@link WalkingAccess}. */
interface Props {
  /** The user's location, as `[longitude, latitude]`. */
  currentLocation: number[];
  /** The stop to walk to. */
  stop: WalkingStop;
  /**
   * Whether walking directions are turned on. When `false`, nothing is shown
   * and no route is requested.
   */
  enabled: boolean;
  /** The section heading. Defaults to "Walk to boarding stop". */
  title?: string;
  /**
   * Called with the walking path when a reliable route has loaded. May return
   * a cleanup function, which runs when the route changes or on unmount.
   */
  onRouteChanged: (feature: Feature<LineString>) => void | (() => void);
}

/**
 * The walking route request state, tagged with the location and stop `key` it
 * was requested for.
 */
type State =
  | { key: string; status: "loading" }
  | { key: string; status: "error"; message: string }
  | { key: string; status: "ready"; route: WalkingRoute };

/**
 * Shows the walking distance and estimated walking route from the user's
 * location to a stop, with a button to reload the route.
 *
 * Requests the route from Mapbox whenever the location or stop changes.
 */
export default function WalkingAccess({
  currentLocation,
  stop,
  enabled,
  onRouteChanged,
  title = "Walk to boarding stop",
}: Props) {
  const lng = currentLocation?.[0];
  const lat = currentLocation?.[1];
  const key = JSON.stringify([lng, lat, stop.locid, stop.lng, stop.lat]);
  const [state, setState] = useState<State>({ key, status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState({ key, status: "loading" });
      return;
    }
    const request = new AbortController();
    setState({ key, status: "loading" });
    getWalkingRoute([lng, lat], stop, request.signal)
      .then((route) => {
        if (!request.signal.aborted) setState({ key, route, status: "ready" });
      })
      .catch((error) => {
        if (!request.signal.aborted)
          setState({
            key,
            message:
              error instanceof Error
                ? error.message
                : "Could not load the walking route.",
            status: "error",
          });
      });
    return () => request.abort();
  }, [enabled, lng, lat, stop.locid, stop.lng, stop.lat, key, retry]);

  const route =
    enabled && state.key === key && state.status === "ready"
      ? state.route
      : undefined;
  useEffect(() => {
    if (route?.status === "ready") return onRouteChanged(route.feature);
  }, [route, onRouteChanged]);

  const straightLine = [lng, lat, stop.lng, stop.lat].every(Number.isFinite)
    ? getNormalizedDistanceString([lng, lat], [stop.lng, stop.lat])
    : "Distance unavailable";
  function refreshWalkingRoute() {
    setRetry((value) => value + 1);
  }
  if (!enabled) return null;
  return (
    <section className="transit-walking-access" aria-label={title}>
      <h4>{title}</h4>
      <WalkingDistance
        enabled
        estimate={route}
        loading={state.key !== key || state.status === "loading"}
        straightLine={straightLine}
      />
      {state.key === key && state.status === "error" && (
        <p role="alert">Could not load walking directions. {state.message}</p>
      )}
      {route?.status === "uncertain" && (
        <p role="status">
          Mapbox could not match this location reliably to nearby walking paths.
        </p>
      )}
      {route?.status === "ready" && (
        <p>The dashed green line shows the estimated walking path.</p>
      )}
      <Button variant="link" onClick={refreshWalkingRoute}>
        {state.status === "error"
          ? "Retry walking directions"
          : "Refresh walking directions"}
      </Button>
    </section>
  );
}
