import React from "react";
import { useTranslation } from "react-i18next";
import "./Indicator.css";
import EarlyIndicator from "./EarlyIndicator";
import LateIndicator from "./LateIndicator";
import { isValidTimestamp } from "../timeUtils";

/** Props for {@link OnTimeIndicator}. */
interface Props {
  /** The scheduled arrival time, in milliseconds since the epoch. */
  scheduled: number;
  /** The estimated arrival time, in milliseconds since the epoch. */
  estimated: number;
}

/**
 * Returns whether a vehicle is estimated to arrive before its scheduled time.
 * Returns `false` when either time is invalid.
 */
export function isEstimatedEarly(scheduled: number, estimated: number) {
  return (
    isValidTimestamp(scheduled) &&
    isValidTimestamp(estimated) &&
    estimated < scheduled
  );
}

/**
 * Returns whether a vehicle is estimated to arrive at exactly its scheduled
 * time. Returns `false` when either time is invalid.
 */
export function estimatedToArriveAtSameTime(
  scheduled: number,
  estimated: number,
) {
  return (
    isValidTimestamp(scheduled) &&
    isValidTimestamp(estimated) &&
    scheduled === estimated
  );
}

/**
 * Shows whether a vehicle is on time, early or late, and by how much. Shows
 * nothing when either time is invalid.
 */
export default function OnTimeIndicator({ scheduled, estimated }: Props) {
  const { t } = useTranslation("ui");
  if (isValidTimestamp(scheduled) && isValidTimestamp(estimated)) {
    if (estimatedToArriveAtSameTime(scheduled, estimated)) {
      return <span className="arrival-on-time"> {t("transit.onTime")}</span>;
    } else {
      if (isEstimatedEarly(scheduled, estimated)) {
        return <EarlyIndicator scheduled={scheduled} estimated={estimated} />;
      } else {
        return <LateIndicator scheduled={scheduled} estimated={estimated} />;
      }
    }
  }

  return null;
}
