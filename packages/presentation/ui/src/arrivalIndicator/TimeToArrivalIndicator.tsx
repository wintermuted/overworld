import React from "react";
import "./Indicator.css";
import { timeDiff } from "./util";
import { isValidTimestamp } from "../timeUtils";

/** Props for {@link TimeToArrivalIndicator}. */
interface Props {
  /** The estimated arrival time, in milliseconds since the epoch. */
  estimated: number;
  /** The current time, in milliseconds since the epoch. */
  now: number;
}

/**
 * Shows the time left until a vehicle arrives, such as "3m 20s", or "Due"
 * once it is due. Shows "-" when either time is invalid.
 */
export default class TimeToArrivalIndicator extends React.PureComponent<Props> {
  /** Renders the time left, "Due", or "-" when either time is invalid. */
  public render() {
    const { estimated, now } = this.props;

    if (isValidTimestamp(estimated) && isValidTimestamp(now)) {
      if (estimated <= now) {
        return "Due";
      }
      const { seconds, minutes } = timeDiff(estimated, now);

      if (minutes === 0) {
        return `${seconds}s`;
      }

      return `${minutes}m ${seconds}s`;
    }

    return "-";
  }
}
