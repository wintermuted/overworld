import { Button } from "@wintermuted/ui-react";
import { Feature, LineString } from "geojson";
import { useFormatters } from "@overworld/i18n";
import React, { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import {
  getWalkingRoute,
  WalkingRoute,
  WalkingStop,
} from "../../../api/mapbox/walking";
import { getDistance } from "../util/turfUtils";
import { WalkingDistance } from "./common/WalkingDistance";

/** The number of meters in a mile. */
const METERS_PER_MILE = 1609.344;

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
  | { key: string; status: "error"; message?: string }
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
  title,
}: Props) {
  const { t } = useTranslation();
  const { formatDistance } = useFormatters();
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
            message: error instanceof Error ? error.message : undefined,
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
    ? formatDistance(
        getDistance([lng, lat], [stop.lng, stop.lat]) * METERS_PER_MILE,
      )
    : t("nearbyStops.walkingAccess.distanceUnavailable");
  function refreshWalkingRoute() {
    setRetry((value) => value + 1);
  }
  if (!enabled) return null;
  const heading = title ?? t("nearbyStops.walkingAccess.title");
  return (
    <section className="transit-walking-access" aria-label={heading}>
      <h4>{heading}</h4>
      <WalkingDistance
        enabled
        estimate={route}
        loading={state.key !== key || state.status === "loading"}
        straightLine={straightLine}
      />
      {state.key === key && state.status === "error" && (
        <p role="alert">
          {state.message ? (
            <Trans
              t={t}
              i18nKey="nearbyStops.walkingAccess.failed"
              values={{ error: state.message }}
              components={{ error: <span translate="no" /> }}
            />
          ) : (
            t("nearbyStops.walkingAccess.failedUnknown")
          )}
        </p>
      )}
      {route?.status === "uncertain" && (
        <p role="status">{t("nearbyStops.walkingAccess.uncertain")}</p>
      )}
      {route?.status === "ready" && (
        <p>{t("nearbyStops.walkingAccess.pathShown")}</p>
      )}
      <Button variant="link" onClick={refreshWalkingRoute}>
        {state.status === "error"
          ? t("nearbyStops.walkingAccess.retry")
          : t("nearbyStops.walkingAccess.refresh")}
      </Button>
    </section>
  );
}
