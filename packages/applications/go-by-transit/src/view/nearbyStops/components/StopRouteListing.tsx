import { Button } from "@wintermuted/ui-react";
import { map, split } from "lodash";
import React, { Component } from "react";
import { TrimetRoute } from "../../../api/trimet/interfaces/types";
import RouteIndicator from "../../../component/route/RouteIndicator";
import "./StopRouteListing.scss";

/** Returns an indicator for each route. */
function getSimpleRouteList(routes: TrimetRoute[]) {
  return map(routes, (route: TrimetRoute) => {
    return (
      <RouteIndicator key={route.route} routeId={route.route} route={route} />
    );
  });
}

/**
 * Returns a list item for each route with its indicator, description and
 * first direction. `onClick` is not used.
 */
function getDetailedRouteList(routes: TrimetRoute[], onClick) {
  return map(routes, (route: TrimetRoute) => {
    const description = split(route.desc, "-")[1];

    return (
      <li className="route-detail-list-item">
        <RouteIndicator key={route.route} routeId={route.route} route={route} />
        <span className="route-description">
          <span>{description}</span>
          <span className="route-description-divider">-</span>
          <span>{route.dir[0].desc}</span>
        </span>
      </li>
    );
  });
}

/** Props for {@link StopRouteListing}. */
interface Props {
  /** The routes that serve the stop. */
  routes: TrimetRoute[];
  /** Called when the user clicks a route. Currently never called. */
  onClick: (route: TrimetRoute) => void;
}

/** The state of {@link StopRouteListing}. */
interface State {
  /** Whether the detailed route list is shown. */
  expanded: boolean;
}

/**
 * Shows the routes that serve a stop, with a button that switches between
 * a compact list and a detailed one.
 */
export default class StopRouteListing extends Component<Props, State> {
  /** Creates the listing, collapsed. */
  constructor(props) {
    super(props);

    this.state = {
      expanded: false
    };

    this.toggleDetails = this.toggleDetails.bind(this);
  }

  /** Switches between the compact and detailed route lists. */
  public toggleDetails() {
    this.setState({
      expanded: !this.state.expanded
    });
  }

  /** Shows the compact or detailed route list. */
  public render() {
    const { routes, onClick } = this.props;
    const { expanded } = this.state;

    if (expanded) {
      return (
        <div>
          <Button onClick={this.toggleDetails}>Details</Button>
          <ul className="route-detail-list">
            {getDetailedRouteList(routes, onClick)}
          </ul>
        </div>
      );
    }

    return (
      <div>
        <span className="serving-label">Routes: </span>
        <span className="route-indicators">{getSimpleRouteList(routes)}</span>
        <Button onClick={this.toggleDetails}>Details</Button>
      </div>
    );
  }
}
