import { Card, CardBody, CardText, Button } from "@wintermuted/ui-react";
import React, { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { getNearbyStops } from "../../../../api/trimet/stops";
import {
  StopLocation,
  TrimetRoute,
} from "../../../../api/trimet/interfaces/types";

/** Props for {@link StopInfo}. */
interface StopInfoParams {
  /** The stop to show. */
  stopLocation: StopLocation;
  /** The route numbers of the stop's current arrivals. */
  arrivalRoutes: number[];
  /** The route numbers the departures are filtered to. */
  selectedRoutes: number[];
  /** Called when the user toggles a route filter, with the route number. */
  onToggleRoute: (route: number) => void;
}

/**
 * Shows a stop's ID and a button for each route that serves it, which the
 * user can toggle to filter departures. Fetches the stop's routes from the
 * TriMet API and lets the user retry if that fails.
 */
function StopInfo({
  stopLocation,
  arrivalRoutes,
  selectedRoutes,
  onToggleRoute,
}: StopInfoParams) {
  const { t } = useTranslation();
  const [routes, setRoutes] = useState<TrimetRoute[]>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const { id, lat, lng } = stopLocation;

  useEffect(() => {
    let active = true;
    setRoutes(undefined);
    setError(false);
    getNearbyStops({ coords: { latitude: lat, longitude: lng } }, 100)
      .then((data) => {
        const stop = data?.location?.find((location) => location.locid === id);
        if (!stop || !Array.isArray(stop.route))
          throw new Error("Stop routes unavailable");
        if (active) setRoutes(stop.route);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [id, lat, lng, retry]);

  const routeNames = new Map<number, string>(
    (routes || []).map((route) => [route.route, route.desc]),
  );
  const routeNumbers = Array.from(
    new Set([
      ...Array.from(routeNames.keys()),
      ...arrivalRoutes,
      ...selectedRoutes,
    ]),
  ).sort((a, b) => a - b);

  return (
    <Card>
      <CardBody>
        <CardText>
          <small style={{ color: "var(--wm-color-text-muted)" }}>
            <Trans
              t={t}
              i18nKey="nearbyStops.stopInfo.stopId"
              values={{ id: stopLocation.id }}
              components={{ id: <span translate="no" /> }}
            />
          </small>
        </CardText>
        <div
          className="transit-destination-connections"
          role="group"
          aria-label={t("nearbyStops.stopInfo.filterLabel")}
        >
          {error ? (
            <span role="alert">
              {t("nearbyStops.stopInfo.routesFailed")}{" "}
              <Button
                variant="link"
                onClick={() => setRetry((value) => value + 1)}
              >
                {t("nearbyStops.stopInfo.retryRoutes")}
              </Button>
            </span>
          ) : !routes ? (
            <span role="status">{t("nearbyStops.stopInfo.loadingRoutes")}</span>
          ) : null}
          {routeNumbers.map((route) => {
            const name = routeNames.get(route);
            return (
              <button
                type="button"
                className="wm-badge transit-stop-route-filter"
                key={route}
                title={
                  name ? undefined : t("nearbyStops.stopInfo.route", { route })
                }
                aria-pressed={selectedRoutes.includes(route)}
                aria-controls="stop-departures"
                onClick={() => onToggleRoute(route)}
              >
                {name ? (
                  <Trans
                    t={t}
                    i18nKey="nearbyStops.stopInfo.namedRouteFilter"
                    values={{ route, name }}
                    components={{
                      hidden: <span className="wm-sr-only" />,
                      route: <span translate="no" title={name} />,
                      name: <span translate="no" />,
                    }}
                  />
                ) : (
                  <Trans
                    t={t}
                    i18nKey="nearbyStops.stopInfo.routeFilter"
                    values={{ route }}
                    components={{
                      hidden: <span className="wm-sr-only" />,
                      route: <span translate="no" />,
                    }}
                  />
                )}
              </button>
            );
          })}
          {routes && !routeNumbers.length && (
            <span>{t("nearbyStops.stopInfo.noRoutes")}</span>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

export default StopInfo;
