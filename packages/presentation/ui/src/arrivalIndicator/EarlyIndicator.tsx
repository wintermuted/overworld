import React from "react";
import "./Indicator.css";
import { timeDiff } from "./util";
import { isValidTimestamp } from "../timeUtils";

/** Props for {@link EarlyIndicator}. */
interface Props {
  /** The scheduled arrival time, in milliseconds since the epoch. */
  scheduled: number;
  /** The estimated arrival time, in milliseconds since the epoch. */
  estimated: number;
}

/**
 * Shows how far ahead of schedule a vehicle is, such as "1m 5s early", or "-"
 * when either time is missing or invalid.
 */
export default class EarlyIndicator extends React.PureComponent<Props> {
  /** Renders the early time, or "-" when either time is invalid. */
  public render() {
    const { scheduled, estimated } = this.props;

    if (isValidTimestamp(scheduled) && isValidTimestamp(estimated)) {
      const { seconds, minutes } = timeDiff(scheduled, estimated);

      if (minutes === 0) {
        return (
          <span className="arrival-estimated-early">{seconds}s early</span>
        );
      }

      return (
        <span className="arrival-estimated-early">
          {minutes}m {seconds}s early
        </span>
      );
    }

    return "-";
  }
}
