import React from "react";
import { Translation } from "react-i18next";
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

      return (
        <Translation ns="ui">
          {(t) => (
            <span className="arrival-estimated-late">
              {minutes === 0
                ? t("transit.late.seconds", { seconds })
                : t("transit.late.minutesSeconds", { minutes, seconds })}
            </span>
          )}
        </Translation>
      );
    }

    return "-";
  }
}
