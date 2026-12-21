import { Button, Tooltip } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { StopLocation } from "../../../../api/trimet/interfaces/types";

/** Props for {@link RouteStopInfo}. */
interface StopInfoParams {
  /** The route's short destination sign. Not used. */
  shortSign: string;
  /** The stop the route departs from. */
  stopLocation: StopLocation;
  /** The route number. */
  routeId: number;
  /** The route direction, `0` or `1`. */
  direction: number;
  /**
   * Whether to show a "From:" label and the stop's name as the link text.
   * When `false`, the link reads "View stop details". Defaults to `true`.
   */
  showFromLabel?: boolean;
}

/**
 * Shows a link to a stop on a route, with buttons to get directions from
 * that stop and to bookmark the route.
 */
export default function RouteStopInfo({
  stopLocation,
  routeId,
  direction,
  showFromLabel = true,
}: StopInfoParams) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  function handleGoClick() {
    const params = new URLSearchParams({
      route: String(routeId),
      direction: String(direction),
      from: String(stopLocation.id),
    });
    navigate(`/nearby/directions?${params}`);
  }

  return (
    <div className="transit-stop-actions">
      <small>
        {showFromLabel && (
          <strong>{t("nearbyStops.routeStopInfo.from")} </strong>
        )}
        <Link to={`/nearby/stops/${stopLocation.id}`}>
          {showFromLabel ? (
            <Trans
              t={t}
              i18nKey="nearbyStops.routeStopInfo.stopWithId"
              values={{ name: stopLocation.desc, id: stopLocation.id }}
              components={{
                name: <span translate="no" />,
                id: <span translate="no" />,
              }}
            />
          ) : (
            t("nearbyStops.routeStopInfo.viewStop")
          )}
        </Link>
      </small>
      <div
        className="transit-stop-action-buttons"
        role="group"
        aria-label={t("nearbyStops.routeStopInfo.actions")}
      >
        <Tooltip text={t("nearbyStops.routeStopInfo.goFromStop")}>
          <Button
            variant="primary"
            onClick={handleGoClick}
            aria-label={t("nearbyStops.routeStopInfo.goFromStop")}
          >
            <FontAwesome name="location-arrow" aria-hidden="true" />
            {t("nearbyStops.routeStopInfo.go")}
          </Button>
        </Tooltip>
        <Tooltip text={t("nearbyStops.routeStopInfo.bookmarkRoute")}>
          <Button
            variant="secondary"
            aria-label={t("nearbyStops.routeStopInfo.bookmarkRoute")}
          >
            <FontAwesome name="bookmark" aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>
    </div>
  );
}
