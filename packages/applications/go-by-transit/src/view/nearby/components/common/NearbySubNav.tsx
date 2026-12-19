import React from "react";
import FontAwesome from "react-fontawesome";
import { NavLink } from "react-router-dom";
import "./NearbySubNav.scss";

/** Props for {@link NearbySubNav}. */
interface Props {
  /** The number of nearby stops, shown on the Stops tab. */
  stopCount: number;
  /** The number of nearby routes, shown on the Routes tab. */
  routeCount: number;
}

/** Shows tabs for switching between the nearby routes and stops views. */
export default function NearbySubNav({ stopCount, routeCount }: Props) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `wm-tab-btn${isActive ? " wm-tab-btn-active" : ""}`;

  return (
    <nav aria-label="Nearby views" className="wm-tab-bar nearby-routes-nav">
      <NavLink to="/nearby/simple-routes" className={linkClass}>
        Routes ({routeCount})
      </NavLink>
      <NavLink to="/nearby/stops" className={linkClass}>
        <FontAwesome name="route" className="route" />
        Stops ({stopCount})
      </NavLink>
    </nav>
  );
}
