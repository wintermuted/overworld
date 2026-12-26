import { Button } from "@wintermuted/ui-react";
import { UserText } from "@overworld/ui";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { getRouteById } from "../../../api/trimet/routeConfig";
import { TrimetRoute } from "../../../api/trimet/interfaces/routes";
import useStopHighlight from "../util/useStopHighlight";
import { stopDetailUrl } from "../util/stopNavigation";

/**
 * Shows a route's directions and the stops in each, with links to each stop
 * and to the full route page. Loads the route details from TriMet, and
 * highlights stops on the map as the user hovers or focuses them.
 *
 * Props:
 * - `routeId`: the route to show.
 * - `onClose`: called when the user closes the panel or presses Escape.
 * - `onMapChanged`: called when the route has loaded, to draw it on the map.
 *   Its second argument is called if the route lines can't be drawn, and it
 *   returns a function that removes the route from the map.
 * - `onStopHighlightChanged`: called with the stop ID to highlight on the
 *   map, or `undefined` to clear the highlight.
 */
export default function NearbyRouteInfo({
  routeId,
  onClose,
  onMapChanged,
  onStopHighlightChanged,
}: {
  routeId: number;
  onClose: () => void;
  onMapChanged?: (route: TrimetRoute, onError: () => void) => () => void;
  onStopHighlightChanged?: (stopId?: number) => void;
}) {
  const { t } = useTranslation();
  const [route, setRoute] = useState<TrimetRoute>();
  const [error, setError] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [mapRetry, setMapRetry] = useState(0);
  const closeButton = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const { clearHighlight, focusStop, hoverStop } = useStopHighlight(
    onStopHighlightChanged,
  );

  useEffect(() => {
    const sidebar = closeButton.current?.closest(".transit-nearby-results");
    if (sidebar) sidebar.scrollTop = 0;
    closeButton.current?.focus({ preventScroll: true });
    let active = true;
    setError(false);
    setRoute(undefined);
    getRouteById(routeId)
      .then((data) => {
        const found = data?.route?.find((item) => item.route === routeId);
        if (
          !found ||
          !Array.isArray(found.dir) ||
          !found.dir.length ||
          !found.dir.every((direction) => Array.isArray(direction.stop))
        ) {
          throw new Error("Invalid route details");
        }
        if (active) setRoute(found);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [routeId, retry]);

  useEffect(() => {
    if (!route || !onMapChanged) return;
    setMapError(false);
    return onMapChanged(route, () => setMapError(true));
  }, [route, onMapChanged, mapRetry]);

  return (
    <section
      className="transit-destination-panel transit-route-info"
      aria-label={t("nearbyStops.routes.details", { id: routeId })}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="transit-destination-panel-header">
        <h2 className="transit-h4-style">
          {route?.desc ? (
            <Trans
              t={t}
              i18nKey="nearbyStops.routeInfo.titleWithName"
              values={{ id: routeId, name: route.desc }}
              components={{ name: <span translate="no" /> }}
            />
          ) : (
            t("nearbyStops.routeInfo.title", { id: routeId })
          )}
        </h2>
        <Button ref={closeButton} variant="ghost" onClick={onClose}>
          {t("nearbyStops.routeInfo.close")}
        </Button>
      </div>
      {error ? (
        <div role="alert">
          <p>{t("nearbyStops.routeInfo.loadFailed")}</p>
          <Button
            variant="secondary"
            onClick={() => setRetry((value) => value + 1)}
          >
            {t("nearbyStops.routeInfo.retry")}
          </Button>
        </div>
      ) : !route ? (
        <p role="status">{t("nearbyStops.routeInfo.loading")}</p>
      ) : (
        <>
          <Link to={`/lines/${routeId}`}>
            {t("nearbyStops.routeInfo.fullDetails")}
          </Link>
          {mapError && (
            <div role="alert">
              <p>{t("nearbyStops.routeInfo.mapFailed")}</p>
              <Button
                variant="secondary"
                onClick={() => {
                  clearHighlight();
                  setMapRetry((value) => value + 1);
                }}
              >
                {t("nearbyStops.routeInfo.retryMap")}
              </Button>
            </div>
          )}
          {route.dir.map((direction) => (
            <details
              key={direction.dir}
              className="transit-simple-route-direction"
              open
              onToggle={(event) => {
                if (!event.currentTarget.open) clearHighlight();
              }}
            >
              <summary>
                <FontAwesome name="caret-right" aria-hidden="true" />
                <UserText>{direction.desc}</UserText>
              </summary>
              <ol className="transit-route-info-stops">
                {direction.stop.map((stop) => (
                  <li key={`${stop.locid}-${stop.seq}`}>
                    <Link
                      to={stopDetailUrl(
                        stop.locid,
                        `${location.pathname}${location.search}${location.hash}`,
                      )}
                      data-stop-id={stop.locid}
                      onMouseEnter={() => hoverStop(stop.locid)}
                      onMouseLeave={() => hoverStop()}
                      onFocus={() => focusStop(stop.locid)}
                      onBlur={() => focusStop()}
                    >
                      <span translate="no">{stop.desc}</span>
                      <small>{stop.locid}</small>
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </>
      )}
    </section>
  );
}
