import { Nav } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import RouteIndicator from "../../../component/route/RouteIndicator";

/** Props for {@link StopLocationArrivalsTableNav}. */
interface Props {
  /** The IDs of the routes that serve the stop, in the order to show them. */
  routes: number[];
  /** The TriMet location ID of the stop, which the tab links point under. */
  locationId: number;
}

/**
 * Shows tabs for filtering a stop's arrivals to all routes or one route,
 * without leaving the stop's page.
 */
function StopLocationArrivalsTableNav({ routes, locationId }: Props) {
  const { t } = useTranslation();
  const stopPath = `/stop/${locationId}`;
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `wm-tab-btn${isActive ? " wm-tab-btn-active" : ""}`;
  return (
    <Nav
      className="wm-tab-bar transit-service-nav"
      aria-label={t("stops.stop.routesNav")}
    >
      <span>
        <NavLink to={stopPath} end className={linkClass}>
          <FontAwesome name="route" className="route" />
          {t("stops.stop.allRoutes")}
        </NavLink>
      </span>
      {routes.map((route) => {
        return (
          <span key={route}>
            <NavLink to={`${stopPath}/route/${route}`} className={linkClass}>
              <RouteIndicator routeId={route} linked={false} />
            </NavLink>
          </span>
        );
      })}
    </Nav>
  );
}

export default StopLocationArrivalsTableNav;
