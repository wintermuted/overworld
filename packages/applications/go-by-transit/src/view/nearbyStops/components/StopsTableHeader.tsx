import cx from "classnames";
import React from "react";
import { TrimetRoute } from "../../../api/trimet/interfaces/types";
import { StopLocationWithDistance } from "../../../state/arrivals/formatStopLocations";
import StopBookmarkControlContainer from "../containers/StopBookmarkControlContainer";
import ReloadIntervalCoordinator from "./ReloadIntervalCoordinator";
import StopInfo from "./StopInfo";
import "./StopsTableHeader.css";

/** Props for {@link StopsTableHeader}. */
interface Props {
  /** The stop to show. When unset, nothing is shown. */
  stopLocation?: StopLocationWithDistance;
  /** Called when the user clicks the reload button. */
  refresh: () => void;
  /**
   * When the next automatic refresh happens, in milliseconds since the epoch,
   * or `null` if none is scheduled.
   */
  nextRefreshAt: number | null;
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** Whether the stop's arrivals are loading. */
  loading: boolean;
  /** Whether the stop's arrivals are shown. Hides the reload button if not. */
  showArrivals: boolean;
  /** Called when the user clicks a route, with that route. */
  onRouteIndicatorClick?: (route: TrimetRoute) => void;
  /** The stop's ID, used for its bookmark. */
  locationId: number;
}

/**
 * Shows a stop's details with buttons to bookmark it and reload its
 * arrivals.
 */
export default function StopsTableHeader(props: Props) {
  const {
    stopLocation,
    loading,
    showArrivals,
    refresh,
    nextRefreshAt,
    now,
    onRouteIndicatorClick,
    locationId,
  } = props;

  if (!stopLocation) {
    return null;
  }

  const classNames = cx("nearbyStops-header", {
    "arrivals-hidden": !showArrivals,
  });

  return (
    <div className={classNames}>
      <StopInfo stopLocation={stopLocation} onClick={onRouteIndicatorClick} />
      <div className="stop-control-section">
        <StopBookmarkControlContainer
          locationId={locationId}
          stopLocation={stopLocation}
        />
        <ReloadIntervalCoordinator
          refresh={refresh}
          nextRefreshAt={nextRefreshAt}
          now={now}
          loading={loading}
          showArrivals={showArrivals}
        />
      </div>
    </div>
  );
}
