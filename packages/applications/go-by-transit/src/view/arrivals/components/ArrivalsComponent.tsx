import React from "react";
import { useTranslation } from "react-i18next";
import { Arrival } from "../../../api/trimet/interfaces/arrivals";
import { StopLocation } from "../../../api/trimet/interfaces/types";
import "../Arrivals.css";
import ArrivalsTableLoadMore from "./ArrivalsTableLoadMore";

/** Props for {@link ArrivalsComponent}. */
interface Props {
  /** Whether arrivals are being fetched. */
  loading: boolean;

  /** The arrivals to show. `undefined` until they have loaded. */
  arrivals?: Arrival[];
  /**
   * Whether fetching arrivals failed. When set, the "No arrivals available."
   * message is hidden.
   */
  loadFailed?: boolean;
  /** Whether to show the arrivals and their status messages. */
  showArrivals: boolean;
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** The stop the arrivals are for. */
  stopLocation?: StopLocation;
}

/** Shows that a stop's arrivals are loading. */
function LoadingArrivals() {
  const { t } = useTranslation();
  return <p role="status">{t("stops.arrivals.loading")}</p>;
}

/** Shows that a stop has no upcoming arrivals. */
function NoArrivals() {
  const { t } = useTranslation();
  return <p className="no-arrivals">{t("stops.arrivals.none")}</p>;
}

/**
 * Shows a stop's arrivals table, or a loading or "No arrivals available."
 * message.
 */
export default class ArrivalsComponent extends React.Component<Props> {
  /** Renders the arrivals table or the matching status message. */
  public render() {
    const {
      arrivals,
      loading,
      showArrivals = true,
      now,
      stopLocation,
    } = this.props;

    return (
      <div className="arrivals-wrapper">
        {loading && showArrivals && !arrivals && <LoadingArrivals />}
        {!loading &&
          !this.props.loadFailed &&
          showArrivals &&
          arrivals?.length === 0 && <NoArrivals />}
        {showArrivals && arrivals && arrivals.length > 0 && (
          <ArrivalsTableLoadMore
            arrivals={arrivals}
            now={now}
            stopLocation={stopLocation}
          />
        )}
      </div>
    );
  }
}
