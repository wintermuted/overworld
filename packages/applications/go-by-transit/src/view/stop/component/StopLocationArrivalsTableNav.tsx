import { Nav } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { NavLink } from "react-router-dom";
import RouteIndicator from "../../../component/route/RouteIndicator";

/** Props for {@link StopLocationArrivalsTableNav}. */
interface Props {
  /** The IDs of the routes that serve the stop, in the order to show them. */
  routes: number[];
  /** The TriMet location ID of the stop. Currently unused. */
  locationId: number;
}

/** Shows tabs for filtering a stop's arrivals to all routes or one route. */
function StopLocationArrivalsTableNav({ routes }: Props) {
  return (
    <Nav className="wm-tab-bar transit-service-nav" aria-label="Stop routes">
      <span>
        <NavLink to="/" className="wm-tab-btn">
          <FontAwesome name="route" className="route" />
          All
        </NavLink>
      </span>
      {routes.map(route => {
        return (
          <span key={route}>
            <NavLink to={`/route/${route}`} className="wm-tab-btn">
              <RouteIndicator routeId={route} linked={false} />
            </NavLink>
          </span>
        );
      })}
    </Nav>
  );
}

export default StopLocationArrivalsTableNav;
