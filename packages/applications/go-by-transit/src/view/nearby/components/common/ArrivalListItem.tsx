import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Arrival } from "../../../../api/trimet/interfaces/arrivals";
import { useTimeDisplay } from "@overworld/ui";
import TimeDiffBadge from "./TimeDiffBadge";
import "./SimpleArrivalListItem.scss";

/** Props for {@link ArrivalListItem}. */
interface ArrivalListItemParams {
  /** An identifier for the item. Not used. */
  id: any;
  /** The arrival to show. */
  arrival: Arrival;
}

/**
 * Shows an arrival's sign and its estimated and scheduled times, linking to
 * the route's detail page for the arrival's stop and direction.
 */
function ArrivalListItem({ id, arrival }: ArrivalListItemParams) {
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();
  const estimatedArrivalTime = arrival.estimated;
  const scheduledArrivalTime = arrival.scheduled;
  const scheduledTime = formatTime(scheduledArrivalTime);

  return (
    <li>
      <Link
        className="transit-arrival-link transit-stop-arrival-link"
        to={`/nearby/simple-routes/${arrival.route}?stop=${arrival.locid}&direction=${arrival.dir}`}
      >
        <strong
          className="transit-stop-arrival-sign"
          title={arrival.shortSign}
          translate="no"
        >
          {arrival.shortSign}
        </strong>
        <div className="transit-stop-arrival-times">
          <TimeDiffBadge
            estimatedArrivalTime={estimatedArrivalTime}
            scheduledArrivalTime={scheduledArrivalTime}
          />
          <span className="transit-stop-arrival-clock-times">
            {estimatedArrivalTime ? (
              <small>
                <Trans
                  t={t}
                  i18nKey="transit.departures.estimated"
                  values={{ time: formatTime(estimatedArrivalTime) }}
                  components={{ time: <span translate="no" /> }}
                />
              </small>
            ) : null}
            <small>
              <Trans
                t={t}
                i18nKey="transit.departures.scheduled"
                values={{ time: scheduledTime }}
                components={{ time: <span translate="no" /> }}
              />
            </small>
          </span>
        </div>
      </Link>
    </li>
  );
}

export default ArrivalListItem;
