import { ListItem } from "@wintermuted/ui-react";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Arrival } from "../../../../api/trimet/interfaces/arrivals";
import {
  Direction,
  StopLocation,
  TrimetRoute,
} from "../../../../api/trimet/interfaces/types";
import { getTimeUntilArrival } from "../../util/timeUtils";
import "./SimpleArrivalListItem.scss";

/** Props for {@link SimpleArrivalListItem}. */
interface ArrivalListItemParams {
  /** An identifier for the item. Not used. */
  id: any;
  /** The arrival to show. */
  arrival: Arrival;
  /** The route of the arrival. Its first direction is shown. */
  route: TrimetRoute;
  /** The stop the arrival is at. */
  stop: StopLocation;
}

/**
 * Shows a route, its direction, its stop and the time until its next
 * arrival, linking to the route's detail page. Shows nothing when `arrival`,
 * `route` or `stop` is missing.
 */
function SimpleArrivalListItem({
  id,
  arrival,
  route,
  stop,
}: ArrivalListItemParams) {
  const { t } = useTranslation("ui");
  const { t: tApp } = useTranslation();
  if (!arrival || !route || !stop) {
    return null;
  }

  const estimatedArrivalTime = arrival.estimated;
  const scheduledArrivalTime = arrival.scheduled;
  const routeDirection: Direction = route.dir[0];
  const routeId = route.route;
  const stopName = stop.desc;
  const timeUntilArrival = getTimeUntilArrival(
    estimatedArrivalTime,
    scheduledArrivalTime,
    t,
  );

  return (
    <ListItem>
      <Link
        className="transit-arrival-link"
        to={`/nearby/simple-routes/${routeId}?stop=${stop.locid}&direction=${routeDirection.dir}`}
      >
        <div className="transit-simple-arrival-content">
          <div className="transit-arrival-heading">
            <strong className="transit-arrival-route" translate="no">
              {routeId}
            </strong>
            <span title={routeDirection.desc} translate="no">
              {routeDirection.desc}
            </span>
          </div>
          <small>
            <Trans
              t={tApp}
              i18nKey="nearbyStops.simpleArrival.atStop"
              values={{ name: stopName, id: stop.locid }}
              components={{
                name: <span title={stopName} translate="no" />,
                id: <span translate="no" />,
              }}
            />
          </small>
        </div>
        <div>
          <strong className="transit-arrival-time">{timeUntilArrival}</strong>
          <br />
        </div>
      </Link>
    </ListItem>
  );
}

export default SimpleArrivalListItem;
