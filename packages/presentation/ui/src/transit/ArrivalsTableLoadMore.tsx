import { Button } from "@wintermuted/ui-react";
import React from "react";
import { Translation } from "react-i18next";
import type { Arrival, StopLocation } from "@overworld/trimet-client";
import type { ArrivalRowProps } from "./ArrivalRow";
import "./Arrivals.css";
import ArrivalsTable from "./ArrivalsTable";

/** Props for {@link ArrivalsTableLoadMore}. */
export interface ArrivalsTableLoadMoreProps {
  /** Whether arrivals are loading. Passed to {@link ArrivalsTable}. */
  loading: boolean;
  /** The arrivals to show, in any order. */
  arrivals: Arrival[];
  /** The current time, in milliseconds since the epoch. */
  now: number;
  /** The stop, whose routes give each arrival's route details. */
  stopLocation: StopLocation;
  /** Renders the route badge for a route number and its details. */
  renderRouteIndicator: ArrivalRowProps["renderRouteIndicator"];
  /** Formats a distance in feet for display. */
  formatDistance: ArrivalRowProps["formatDistance"];
}

/** The state of {@link ArrivalsTableLoadMore}. */
interface State {
  /** Whether all arrivals are shown rather than only the first five. */
  showMore: boolean;
}

/**
 * Shows a table of the first five arrivals at a stop, with a button that
 * shows or hides the rest.
 */
export default class ArrivalsTableLoadMore extends React.Component<
  ArrivalsTableLoadMoreProps,
  State
> {
  /** Creates the table with only the first five arrivals shown. */
  constructor(props: ArrivalsTableLoadMoreProps) {
    super(props);

    this.state = {
      showMore: false,
    };

    this.toggleShowMore = this.toggleShowMore.bind(this);
  }

  /** Renders the arrivals table and, if there are over five, the toggle. */
  public render() {
    const {
      arrivals,
      loading = true,
      now,
      renderRouteIndicator,
      formatDistance,
      stopLocation,
    } = this.props;
    const { showMore } = this.state;
    const arrivalsCount = arrivals && arrivals.length;

    return (
      <div className="arrivals-wrapper">
        <ArrivalsTable
          arrivals={arrivals}
          loading={loading}
          now={now}
          renderRouteIndicator={renderRouteIndicator}
          formatDistance={formatDistance}
          stopLocation={stopLocation}
          showMore={showMore}
        />
        {arrivalsCount > 5 && this.showLoadMoreControl(showMore, arrivalsCount)}
      </div>
    );
  }

  private showLoadMoreControl(showMore: boolean, arrivalCount: number) {
    const additionalArrivals = arrivalCount - 5;

    return (
      <Translation ns="ui">
        {(t) => (
          <div className="arrivals-load-more-control">
            <div className="load-more-flex-container">
              {showMore && (
                <Button onClick={this.toggleShowMore}>
                  {t("transit.arrivals.showFirst", { count: 5 })}
                </Button>
              )}
              {!showMore && (
                <Button onClick={this.toggleShowMore}>
                  {t("transit.arrivals.showMore", {
                    count: additionalArrivals,
                  })}
                </Button>
              )}
            </div>
          </div>
        )}
      </Translation>
    );
  }

  private toggleShowMore() {
    this.setState({
      showMore: !this.state.showMore,
    });
  }
}
