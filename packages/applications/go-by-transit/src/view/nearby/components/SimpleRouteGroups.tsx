import React from "react";
import { Badge, ListGroup, ListItem } from "@wintermuted/ui-react";
import {
  faBus,
  faCableCar,
  faTrain,
  faTrainTram,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import FontAwesome from "react-fontawesome";
import { isolate, useFormatters } from "@overworld/i18n";
import { UserText } from "@overworld/ui";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";
import { PLANNER_BUS_COLOR } from "../../../api/trimet/plannerRouteColors";
import { stopMode } from "../../../api/trimet/stopCatalog";
import { TrimetRoute } from "../../../api/trimet/interfaces/types";
import { getDistance } from "../util/turfUtils";
import { getTimeUntilArrival } from "../util/timeUtils";
import { WalkingDistance } from "./common/WalkingDistance";
import { getArrivalTime, getDisplayRoutes } from "./nearbyRouteArrivals";

const SERVICE_ICONS = {
  Bus: faBus,
  Rail: faTrain,
  Streetcar: faTrainTram,
  "Aerial tram": faCableCar,
};

/** The number of meters in a mile. */
const METERS_PER_MILE = 1609.344;

/**
 * Returns the screen reader text that names a route's service, such as
 * "Bus route".
 *
 * @param mode - The route's service, or `undefined` when it isn't known.
 * @param isFx - Whether the route is a Frequent Express (FX) bus.
 * @param t - Translates the text.
 */
function serviceLabel(
  mode: ReturnType<typeof stopMode>,
  isFx: boolean,
  t: TFunction,
) {
  if (isFx) return t("nearbyStops.routeGroups.fxBus");
  switch (mode) {
    case "Bus":
      return t("nearbyStops.routeGroups.busRoute");
    case "Rail":
      return t("nearbyStops.routeGroups.railRoute");
    case "Streetcar":
      return t("nearbyStops.routeGroups.streetcarRoute");
    case "Aerial tram":
      return t("nearbyStops.routeGroups.aerialTramRoute");
    default:
      return t("nearbyStops.routeGroups.route");
  }
}

/**
 * Shows a route's number with its service icon, tinted with the planner's bus
 * color for regular (non-FX) buses.
 */
function ExploreRouteBadge({ route }: { route: TrimetRoute }) {
  const mode = stopMode(route);
  const isFx = /^\s*FX\s*\d+\b/i.test(route.desc);
  const color = mode === "Bus" && !isFx ? PLANNER_BUS_COLOR : undefined;
  const { t } = useTranslation();

  return (
    <Badge
      className="transit-explore-route-badge"
      style={
        color
          ? {
              borderColor: color,
              backgroundColor: `color-mix(in srgb, ${color} 12%, var(--wm-color-surface-solid))`,
            }
          : undefined
      }
    >
      {mode && (
        <FontAwesomeIcon icon={SERVICE_ICONS[mode]} aria-hidden="true" />
      )}
      <span className="wm-sr-only">{serviceLabel(mode, isFx, t)} </span>
      <strong>{route.route}</strong>
    </Badge>
  );
}
/** Props for {@link SimpleRouteGroups}. */
interface Props {
  /** The nearby routes to show, with their directions, stops and arrivals. */
  displayRoutes: ReturnType<typeof getDisplayRoutes>;
  /** The user's location, as `[longitude, latitude]`. */
  currentLocation: number[];
  /** Whether walking distances are shown next to each stop. */
  walkingEnabled: boolean;
  /** Whether walking distances are still loading. */
  walkingLoading: boolean;
  /**
   * Called with a stop's id when its link gets focus, and with no id when it
   * loses focus.
   */
  focusStop: (stopId?: number) => void;
  /**
   * Called with a stop's id when the pointer enters its link, and with no id
   * when it leaves.
   */
  hoverStop: (stopId?: number) => void;
  /** Called when the user opens a route's details, to clear any highlight. */
  clearHighlight: () => void;
  /** Called when the user expands or collapses a route or direction. */
  handleDisclosureToggle: React.ReactEventHandler<HTMLDetailsElement>;
  /**
   * The ref set to the route details link the user clicked, so focus can
   * return to it.
   */
  infoButton: React.RefObject<HTMLAnchorElement | null>;
  /** Returns the URL query string that opens a route's details. */
  routeInfoSearch: (routeId: number) => string;
}

/**
 * Shows nearby routes as expandable groups by direction, listing each stop's
 * next arrival and walking distance, with links to stop arrivals and route
 * details.
 */
export default function SimpleRouteGroups({
  displayRoutes,
  currentLocation,
  walkingEnabled,
  walkingLoading,
  focusStop,
  hoverStop,
  clearHighlight,
  handleDisclosureToggle,
  infoButton,
  routeInfoSearch,
}: Props) {
  const { t } = useTranslation("ui");
  const { t: tApp } = useTranslation();
  const { formatDistance } = useFormatters();
  return (
    <div
      className="transit-route-groups"
      role="group"
      aria-label={tApp("nearbyStops.routeGroups.arrivals")}
    >
      {displayRoutes.map(({ route, routeName, directions }) => (
        <div key={route.route} className="transit-simple-route">
          <details
            className="transit-simple-route-group"
            onToggle={handleDisclosureToggle}
            aria-labelledby={`nearby-route-${route.route}`}
            open
          >
            <summary
              id={`nearby-route-${route.route}`}
              className="transit-simple-route-heading"
            >
              <FontAwesome name="caret-right" aria-hidden="true" />
              <ExploreRouteBadge route={route} />
              <UserText title={routeName}>{routeName}</UserText>
            </summary>
            {directions.map((direction) => (
              <details
                key={direction.key}
                className="transit-simple-route-direction"
                onToggle={handleDisclosureToggle}
                aria-labelledby={`nearby-direction-${direction.key}`}
                open
              >
                <summary id={`nearby-direction-${direction.key}`}>
                  <FontAwesome name="caret-right" aria-hidden="true" />
                  <UserText>{direction.direction.desc}</UserText>
                </summary>
                <span id={`nearby-stops-label-${direction.key}`} hidden>
                  <Trans
                    t={tApp}
                    i18nKey="nearbyStops.routeGroups.stops"
                    values={{
                      route: route.route,
                      direction: direction.direction.desc,
                    }}
                    components={{ name: <span translate="no" /> }}
                  />
                </span>
                <ListGroup
                  aria-labelledby={`nearby-stops-label-${direction.key}`}
                >
                  {direction.stops.map(
                    ({ stop, arrivals, distanceMiles, walkingEstimate }) => {
                      const arrival = arrivals[0];
                      const arrivalTime = getArrivalTime(arrival);
                      const arrivalLabel = !arrival
                        ? tApp("nearbyStops.routeGroups.noArrivals")
                        : arrivalTime == null
                          ? t("time.unavailable")
                          : getTimeUntilArrival(
                              arrival.estimated,
                              arrival.scheduled,
                              t,
                            );
                      const distanceLabel =
                        distanceMiles == null
                          ? tApp(
                              "nearbyStops.walkingAccess.distanceUnavailable",
                            )
                          : formatDistance(
                              getDistance(currentLocation, [
                                stop.lng,
                                stop.lat,
                              ]) * METERS_PER_MILE,
                            );

                      return (
                        <ListItem
                          key={stop.locid}
                          className="transit-simple-route-item"
                        >
                          <Link
                            className="transit-simple-route-stop"
                            data-stop-id={stop.locid}
                            onBlur={() => focusStop()}
                            onFocus={() => focusStop(stop.locid)}
                            onMouseEnter={() => hoverStop(stop.locid)}
                            onMouseLeave={() => hoverStop()}
                            to={`/nearby/simple-routes/${route.route}?stop=${stop.locid}&direction=${direction.direction.dir}`}
                          >
                            <span className="transit-simple-route-stop-name">
                              <span translate="no">{stop.desc}</span>
                              <small className="transit-simple-route-stop-id">
                                {tApp("nearbyStops.routeGroups.stopId", {
                                  id: stop.locid,
                                })}
                              </small>
                            </span>
                            <span className="transit-simple-route-arrivals">
                              <strong>{arrivalLabel}</strong>
                              <WalkingDistance
                                enabled={walkingEnabled}
                                loading={walkingLoading}
                                estimate={walkingEstimate}
                                straightLine={distanceLabel}
                              />
                            </span>
                            <span className="transit-simple-route-action">
                              <Trans
                                t={tApp}
                                i18nKey="nearbyStops.routeGroups.viewArrivals"
                                components={{
                                  arrow: <span aria-hidden="true" />,
                                }}
                              />
                            </span>
                          </Link>
                        </ListItem>
                      );
                    },
                  )}
                </ListGroup>
              </details>
            ))}
          </details>
          <Link
            className="transit-simple-route-details-link"
            to={{ search: routeInfoSearch(route.route) }}
            aria-label={tApp("nearbyStops.routes.viewDetails", {
              id: route.route,
            })}
            title={tApp("nearbyStops.routes.details", {
              id: isolate(String(route.route)),
            })}
            onClick={(event) => {
              infoButton.current = event.currentTarget;
              clearHighlight();
            }}
          >
            <FontAwesome name="info-circle" aria-hidden="true" />
          </Link>
        </div>
      ))}
    </div>
  );
}
