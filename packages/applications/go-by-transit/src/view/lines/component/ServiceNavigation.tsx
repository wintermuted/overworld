import { isNumber } from "lodash";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router-dom";
import { SERVICE_BRANDS } from "../serviceBrands";

/**
 * Shows tabs for each kind of transit service, or a breadcrumb trail when the
 * URL is for a single route, such as `/lines/90`.
 */
function ServiceNavigation() {
  const { t } = useTranslation();
  const location = useLocation();
  const [a, b, routeId] = location.pathname.split("/");
  const value = routeId ? parseInt(routeId, 10) : null;
  const isRoute = value && isNumber(value);
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `wm-tab-btn${isActive ? " wm-tab-btn-active" : ""}`;

  if (isRoute) {
    return (
      <div className="transit-container">
        <nav
          aria-label={t("lines.breadcrumb.label")}
          className="transit-breadcrumbs"
        >
          <Link to="/lines">{t("lines.breadcrumb.lines")}</Link>
          <span aria-hidden="true">/</span>
          <Link to="/lines/max" translate="no">
            {SERVICE_BRANDS.max}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" translate="no">
            {routeId}
          </span>
        </nav>
      </div>
    );
  }

  return (
    <div className="transit-container">
      <nav
        aria-label={t("lines.serviceNav.label")}
        className="wm-tab-bar transit-service-nav"
      >
        <NavLink to="/lines/all" className={linkClass}>
          <FontAwesome name="route" className="route" />{" "}
          {t("lines.serviceNav.all")}
        </NavLink>
        <NavLink to="/lines/max" className={linkClass}>
          <FontAwesome name="train" className="train" />{" "}
          <span translate="no">{SERVICE_BRANDS.max}</span>
        </NavLink>
        <NavLink to="/lines/streetcar" className={linkClass}>
          <FontAwesome name="train" className="train" />{" "}
          <span translate="no">{SERVICE_BRANDS.streetcar}</span>
        </NavLink>
        <NavLink to="/lines/bus" className={linkClass}>
          <FontAwesome name="bus" className="bus" /> {t("lines.serviceNav.bus")}
        </NavLink>
        <NavLink to="/lines/wes" className={linkClass}>
          <FontAwesome name="subway" className="subway" />{" "}
          <span translate="no">{SERVICE_BRANDS.wes}</span>
        </NavLink>
      </nav>
      <br />
    </div>
  );
}

export default ServiceNavigation;
