import { Badge } from "@wintermuted/ui-react";
import React from "react";
import {
  getTimeDifferenceInMinutes,
  getTimeUntilArrival
} from "./timeUtils";

/** Props for {@link TimeDiffBadge}. */
interface TimeDiffBadgeParams {
  /**
   * The estimated arrival time, in milliseconds since the epoch, or `0` when
   * there is no estimate.
   */
  estimatedArrivalTime: number;
  /**
   * The scheduled arrival time, in milliseconds since the epoch, or `0` when
   * there is no schedule.
   */
  scheduledArrivalTime: number;
}

/**
 * Shows a badge with the time until arrival and whether the vehicle is early,
 * on time or late, colored by that status.
 */
function TimeDiffBadge({
  estimatedArrivalTime,
  scheduledArrivalTime
}: TimeDiffBadgeParams) {
  const timeUntilArrival = getTimeUntilArrival(
    estimatedArrivalTime,
    scheduledArrivalTime
  );
  const hasEstimate = Number.isFinite(estimatedArrivalTime) && estimatedArrivalTime > 0;
  const hasSchedule = Number.isFinite(scheduledArrivalTime) && scheduledArrivalTime > 0;
  const difference = hasEstimate && hasSchedule
    ? getTimeDifferenceInMinutes(scheduledArrivalTime, estimatedArrivalTime)
    : null;
  const status = !hasEstimate ? "Scheduled" : !hasSchedule ? "Estimated" :
    difference === 0 ? "On Time" : difference < 0 ? "Late" : "Early";
  const color = difference === null ? "neutral" :
    difference === 0 ? "success" : difference < 0 ? "danger" : "info";

  return (
    <Badge tone={color}>
      <span>
        {timeUntilArrival} | {status}
      </span>
    </Badge>
  );
}

export default TimeDiffBadge;
