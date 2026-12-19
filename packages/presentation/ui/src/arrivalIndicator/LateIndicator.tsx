import React from "react";
import "./Indicator.css";
import { timeDiff } from "./util";
import { isValidTimestamp } from "../timeUtils";

/** Props for {@link LateIndicator}. */
interface Props {
  /** The scheduled arrival time, in milliseconds since the epoch. */
  scheduled: number;
  /** The estimated arrival time, in milliseconds since the epoch. */
  estimated: number;
}

/**
 * Shows how far behind schedule a vehicle is, such as "1m 5s late", or "-"
 * when either time is missing or invalid.
 */
export default class LateIndicator extends React.PureComponent<Props> {
  /** Renders the late time, or "-" when either time is invalid. */
  public render() {
    const { scheduled, estimated } = this.props;

    if (isValidTimestamp(scheduled) && isValidTimestamp(estimated)) {
      const { seconds, minutes } = timeDiff(estimated, scheduled);

      if (minutes === 0) {
        return (
          <span className="arrival-estimated-late">{seconds}s late</span>
        );
      }

      return (
        <span className="arrival-estimated-late">
          {minutes}m {seconds}s late
        </span>
      );
    }

    return "-";
  }
}
