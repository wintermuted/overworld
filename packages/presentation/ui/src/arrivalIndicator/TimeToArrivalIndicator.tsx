import React from "react";
import { Translation } from "react-i18next";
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
      const { seconds, minutes } = timeDiff(estimated, now);
      return (
        <Translation ns="ui">
          {(t) =>
            estimated <= now
              ? t("time.due")
              : minutes === 0
                ? t("transit.countdown.seconds", { seconds })
                : t("transit.countdown.minutesSeconds", { minutes, seconds })
          }
        </Translation>
      );
    }

    return "-";
  }
}
