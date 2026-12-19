import React from "react";
import ReloadButton from "../../../component/buttons/ReloadButton";
import "../../nearby/components/NearbyViewComponent.scss";

/** Props for {@link ReloadIntervalCoordinator}. */
interface Props {
  /** Called when the user clicks the reload button. */
  refresh: () => void;
  /**
   * When the next automatic refresh happens, in milliseconds since the epoch,
   * or `null` if none is scheduled, in which case the countdown shows 30.
   */
  nextRefreshAt: number | null;
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** Whether arrivals are loading. Disables the button. */
  loading: boolean;
  /** Whether arrivals are shown. When `false`, nothing is shown. */
  showArrivals: boolean;
}

/**
 * Shows a button that reloads a stop's arrivals, with a countdown in seconds
 * to the next automatic refresh.
 */
export default function ReloadIntervalCoordinator({
  refresh,
  nextRefreshAt,
  now,
  loading,
  showArrivals,
}: Props) {
  if (!showArrivals) return null;
  const seconds =
    nextRefreshAt === null
      ? 30
      : Math.max(0, Math.ceil((nextRefreshAt - now) / 1000));
  return (
    <div className="stops-reload-button">
      <ReloadButton disabled={loading} onClick={refresh}>
        <span className="count-down-label">{seconds}</span>
      </ReloadButton>
    </div>
  );
}
