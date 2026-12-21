import { Button } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
import type { Arrival } from "../../../api/trimet/interfaces/arrivals";
import type { TrimetRoute } from "../../../api/trimet/interfaces/types";
import type { StopLocationWithDistance } from "../../../state/arrivals/formatStopLocations";
import ArrivalsComponent from "../../arrivals/components/ArrivalsComponent";
import "../../nearby/components/NearbyViewComponent.scss";
import StopsTableHeader from "./StopsTableHeader";

/** Props for {@link StopComponent}. */
interface Props {
  /** The stop to show. Its header is hidden until it is set. */
  stopLocation?: StopLocationWithDistance;
  /** The stop's ID. */
  locationId: number;
  /** Whether the stop's arrivals are loading. */
  loading: boolean;
  /** Whether loading failed. No error is shown when unset. */
  loadFailed?: boolean;
  /** The stop's latest arrivals, if any have been received. */
  arrivals?: Arrival[];
  /** Called when the user asks to reload the arrivals. */
  refresh: () => void;
  /**
   * When the next automatic refresh happens, in milliseconds since the epoch,
   * or `null` if none is scheduled.
   */
  nextRefreshAt: number | null;
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** Whether to show the stop's arrivals and the reload button. */
  showArrivals: boolean;
  /** Called when the user clicks a route, with that route. */
  onRouteIndicatorClick?: (route: TrimetRoute) => void;
}

/**
 * Shows a stop's header and, when enabled, its arrivals, with loading and
 * error messages.
 */
export default function StopComponent(props: Props) {
  const { loadFailed, loading, locationId, refresh, showArrivals } = props;
  const { t } = useTranslation();
  return (
    <article className="stop">
      <StopsTableHeader {...props} />
      {loading && !props.stopLocation && (
        <p role="status">{t("nearbyStops.stop.loading", { id: locationId })}</p>
      )}
      {loadFailed && (
        <div>
          <p role="alert">
            {t("nearbyStops.stop.loadFailed", { id: locationId })}
            {props.arrivals && ` ${t("nearbyStops.stop.showingLast")}`}
          </p>
          <Button onClick={refresh} disabled={loading}>
            {t("nearbyStops.stop.tryAgain")}
          </Button>
        </div>
      )}
      {showArrivals && <ArrivalsComponent {...props} />}
    </article>
  );
}
