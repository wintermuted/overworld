import { Badge } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { getTimeDifferenceInMinutes, getTimeUntilArrival } from "./timeUtils";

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
  scheduledArrivalTime,
}: TimeDiffBadgeParams) {
  const { t } = useTranslation("ui");
  const timeUntilArrival = getTimeUntilArrival(
    estimatedArrivalTime,
    scheduledArrivalTime,
    t,
  );
  const hasEstimate =
    Number.isFinite(estimatedArrivalTime) && estimatedArrivalTime > 0;
  const hasSchedule =
    Number.isFinite(scheduledArrivalTime) && scheduledArrivalTime > 0;
  const difference =
    hasEstimate && hasSchedule
      ? getTimeDifferenceInMinutes(scheduledArrivalTime, estimatedArrivalTime)
      : null;
  const status = !hasEstimate
    ? t("time.status.scheduled")
    : !hasSchedule
      ? t("time.status.estimated")
      : difference === 0
        ? t("time.status.onTime")
        : difference < 0
          ? t("time.status.late")
          : t("time.status.early");
  const color =
    difference === null
      ? "neutral"
      : difference === 0
        ? "success"
        : difference < 0
          ? "danger"
          : "info";

  return (
    <Badge tone={color}>
      <span>
        {t("time.countdownStatus", { countdown: timeUntilArrival, status })}
      </span>
    </Badge>
  );
}

export default TimeDiffBadge;
