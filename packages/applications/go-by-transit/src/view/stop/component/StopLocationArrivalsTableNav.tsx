import { Nav } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  return (
    <Nav
      className="wm-tab-bar transit-service-nav"
      aria-label={t("stops.stop.routesNav")}
    >
      <span>
        <NavLink to="/" className="wm-tab-btn">
          <FontAwesome name="route" className="route" />
          {t("stops.stop.allRoutes")}
        </NavLink>
      </span>
      {routes.map((route) => {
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
