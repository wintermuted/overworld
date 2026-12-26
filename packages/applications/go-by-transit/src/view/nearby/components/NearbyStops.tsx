import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  ListGroup,
  ListItem,
} from "@wintermuted/ui-react";
import { useFormatters } from "@overworld/i18n";
import type { TFunction } from "i18next";
import React, { useEffect } from "react";
import { UserText } from "@overworld/ui";
import { Trans, useTranslation } from "react-i18next";
import { walkingErrorText } from "../../../i18n/errorText";
import { Link } from "react-router";
import {
  StopData,
  StopLocation,
  TrimetRoute,
} from "../../../api/trimet/interfaces/types";
import RouteIndicator from "../../../component/route/RouteIndicator";
import Loading from "../../loading/Loading";
import { getDistance } from "../util/turfUtils";
import useStopHighlight from "../util/useStopHighlight";
import useWalkingEstimates from "../util/useWalkingEstimates";
import NearbySubNav from "./common/NearbySubNav";
import { WalkingDistance } from "./common/WalkingDistance";
import "./NearbyViewComponent.scss";

/** The number of meters in a mile. */
const METERS_PER_MILE = 1609.344;

/**
 * Returns a list item for each direction of a route at a stop, with a link to
 * directions on that route from the stop.
 */
function getRouteDirections(
  route: TrimetRoute,
  stop: StopLocation,
  t: TFunction,
) {
  return route.dir.map((direction) => (
    <ListItem
      key={`${route.route}-${direction.dir}`}
      className="transit-nearby-stop-route"
    >
      <span className="transit-nearby-stop-route-description">
        <RouteIndicator routeId={route.route} />{" "}
        <UserText>{direction.desc}</UserText>
      </span>
      <Link
        className="wm-btn wm-btn-primary transit-nearby-stop-route-go"
        to={`/nearby/directions?route=${route.route}&direction=${direction.dir}&from=${stop.locid}`}
      >
        <Trans
          t={t}
          i18nKey="nearbyStops.stops.go"
          values={{
            route: route.route,
            direction: direction.desc,
            stop: stop.desc,
            id: stop.locid,
          }}
          components={{
            hidden: <span className="wm-sr-only" />,
            name: <span translate="no" />,
          }}
        />
      </Link>
    </ListItem>
  ));
}

/** Props for {@link NearbyStops}. */
export interface NearbyStopsProps {
  /** The nearby stops. `undefined` while they are loading. */
  nearbyStops: StopData;
  /** The search radius. Changing it clears the map highlight. */
  radiusSize: number;
  /** Called when the search radius changes. Not used by this component. */
  handleRadiusSelectionChange: (e: any) => void;
  /** The number of nearby stops, shown in the sub-navigation. */
  stopCount: number;
  /** The number of nearby routes, shown in the sub-navigation. */
  routeCount: number;
  /** The user's location, as `[longitude, latitude]`. */
  currentLocation: number[];
  /**
   * Called with the stop ID to highlight on the map, or `undefined` to clear
   * the highlight.
   */
  onStopHighlightChanged?: (stopId?: number) => void;
  /**
   * Whether walking estimates are on. When on, stops are sorted by walking
   * distance. Defaults to `false`.
   */
  walkingEnabled?: boolean;
}

/**
 * Shows the stops near the user, with the route directions at each stop and
 * the distance to it, and highlights a stop on the map when the user hovers
 * or focuses it.
 */
export default function NearbyStops({
  nearbyStops,
  radiusSize,
  handleRadiusSelectionChange,
  routeCount,
  stopCount,
  currentLocation,
  onStopHighlightChanged,
  walkingEnabled = false,
}: NearbyStopsProps) {
  const { t } = useTranslation();
  const { formatDistance } = useFormatters();
  const { clearHighlight, focusStop, hoverStop } = useStopHighlight(
    onStopHighlightChanged,
  );
  const walking = useWalkingEstimates(
    currentLocation,
    nearbyStops?.location ?? [],
    walkingEnabled,
  );

  useEffect(() => {
    clearHighlight();
  }, [nearbyStops, radiusSize, walkingEnabled, walking.status, clearHighlight]);

  if (!nearbyStops) {
    return <Loading />;
  }

  const stopLocations = [...nearbyStops.location];
  if (walkingEnabled && walking.status === "ready") {
    stopLocations.sort((first, second) => {
      const firstEstimate = walking.estimates.get(first.locid);
      const secondEstimate = walking.estimates.get(second.locid);
      const firstDistance =
        firstEstimate?.status === "ready" ? firstEstimate.meters : Infinity;
      const secondDistance =
        secondEstimate?.status === "ready" ? secondEstimate.meters : Infinity;
      return firstDistance - secondDistance || first.locid - second.locid;
    });
  }

  return (
    <div className="stops-wrapper scrollarea">
      <NearbySubNav routeCount={routeCount} stopCount={stopCount} />
      <br />
      {!walkingEnabled && <p>{t("nearbyStops.stops.walkingOff")}</p>}
      {walkingEnabled && walking.status === "loading" && (
        <p role="status">{t("nearbyStops.routes.walkingLoading")}</p>
      )}
      {walkingEnabled && walking.status === "error" && (
        <div role="alert">
          <p>
            {t("nearbyStops.stops.walkingFailed", {
              reason: walkingErrorText(t, walking.errorCode ?? "unknown"),
            })}
          </p>
          <Button variant="secondary" onClick={walking.refresh}>
            {t("nearbyStops.routes.walkingRetry")}
          </Button>
        </div>
      )}
      {walkingEnabled && walking.status === "ready" && (
        <>
          <p role="status">{t("nearbyStops.stops.walkingSorted")}</p>
          <Button variant="link" onClick={walking.refresh}>
            {t("nearbyStops.routes.walkingRefresh")}
          </Button>
        </>
      )}
      {stopLocations.map((stopLocation: StopLocation) => (
        <React.Fragment key={stopLocation.locid}>
          <Card
            data-stop-id={stopLocation.locid}
            onMouseEnter={() => hoverStop(stopLocation.locid)}
            onMouseLeave={() => hoverStop()}
            onFocusCapture={() => focusStop(stopLocation.locid)}
            onBlurCapture={(event) => {
              if (
                !(event.relatedTarget instanceof Node) ||
                !event.currentTarget.contains(event.relatedTarget)
              ) {
                focusStop();
              }
            }}
          >
            <CardHeader
              as="h2"
              className="transit-nearby-stop-heading transit-h6-style"
            >
              <Link
                className="transit-nearby-stop-heading-link"
                to={`/nearby/stops/${stopLocation.locid}`}
              >
                <span className="transit-nearby-stop-name" translate="no">
                  {stopLocation.desc}
                </span>
                <span className="transit-nearby-stop-id">
                  <Badge>{stopLocation.locid}</Badge>
                </span>
              </Link>
            </CardHeader>
            {stopLocation.route?.length ? (
              <ListGroup>
                {stopLocation.route.map((r) =>
                  getRouteDirections(r, stopLocation, t),
                )}
              </ListGroup>
            ) : null}
            <CardFooter style={{ color: "var(--wm-color-text-muted)" }}>
              <WalkingDistance
                enabled={walkingEnabled}
                loading={walking.status === "loading"}
                estimate={walking.estimates.get(stopLocation.locid)}
                straightLine={formatDistance(
                  getDistance(currentLocation, [
                    stopLocation.lng,
                    stopLocation.lat,
                  ]) * METERS_PER_MILE,
                )}
              />
            </CardFooter>
          </Card>
          <br />
        </React.Fragment>
      ))}
    </div>
  );
}
