import { filter, includes, isEmpty, map } from "lodash";
import React, { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import {
  RouteDataResultSet,
  TrimetRoute,
} from "../../../api/trimet/interfaces/routes";
import { getAllRoutes } from "../../../api/trimet/routeConfig";
import {
  BLUE_LINE_NUMBER,
  GREEN_LINE_NUMBER,
  ORANGE_LINE_NUMBER,
  RED_LINE_NUMBER,
  YELLOW_LINE_NUMBER,
} from "../../../api/trimet/constants";
import RouteListItem from "../../../component/route/RouteListItem";
import {
  createRoutesDictionary,
  RouteDataDictionary,
} from "../routeDictionary";
import Loading from "../../loading/Loading";
import { SERVICE_BRANDS } from "../serviceBrands";

const WES = 203;
const AREIAL_TRAM = 208;
const STREET_CAR_ONE = 193;
const STREET_CAR_TWO = 194;
const STREET_CAR_THREE = 195;
/** The kinds of TriMet route, as given in a route's `type`. */
enum ROUTE_TYPE {
  BUS = "B",
  RAIL = "R",
}

/** The services that have a lines page, by their path under `/lines`. */
export type LineService = "max" | "streetcar" | "wes" | "bus";

/**
 * Returns the service a route belongs to, from its route number.
 *
 * @returns The service, or `undefined` for the aerial tram, which has no
 * lines page.
 */
export function getLineService(routeId: number): LineService | undefined {
  if (
    includes(
      [
        RED_LINE_NUMBER,
        BLUE_LINE_NUMBER,
        GREEN_LINE_NUMBER,
        YELLOW_LINE_NUMBER,
        ORANGE_LINE_NUMBER,
      ],
      routeId,
    )
  ) {
    return "max";
  }
  if (includes([STREET_CAR_ONE, STREET_CAR_TWO, STREET_CAR_THREE], routeId)) {
    return "streetcar";
  }
  if (routeId === WES) {
    return "wes";
  }
  if (routeId === AREIAL_TRAM) {
    return undefined;
  }
  return "bus";
}

/** Returns the bus routes in a set of routes. */
export function getBusLines(routes: RouteDataDictionary): TrimetRoute[] {
  return filter(routes, (route) => route.type === ROUTE_TYPE.BUS);
}

/**
 * Returns the MAX light rail routes in a set of routes: the rail routes other
 * than WES, the aerial tram and the streetcar lines.
 */
export function getMaxLines(routes: RouteDataDictionary): TrimetRoute[] {
  return filter(routes, (route) => {
    return (
      route.type === ROUTE_TYPE.RAIL &&
      !includes(
        [WES, AREIAL_TRAM, STREET_CAR_ONE, STREET_CAR_TWO, STREET_CAR_THREE],
        route.id,
      )
    );
  });
}

/** Returns the Portland Streetcar routes in a set of routes. */
export function getStreetCarLines(routes: RouteDataDictionary): TrimetRoute[] {
  return filter(routes, (route) => {
    return (
      route.type === ROUTE_TYPE.RAIL &&
      includes([STREET_CAR_ONE, STREET_CAR_TWO, STREET_CAR_THREE], route.id)
    );
  });
}

/** Returns the WES commuter rail route in a set of routes. */
export function getWesCommuterRail(routes: RouteDataDictionary): TrimetRoute[] {
  return filter(routes, (route) => {
    return route.type === ROUTE_TYPE.RAIL && includes([WES], route.id);
  });
}

/**
 * Returns a {@link RouteListItem} for each route.
 *
 * @param routes - The routes to show.
 * @param headingLevel - The level of each card's heading: 3 under a heading
 *   for the group, or 2 when the routes are the whole page. Defaults to 2.
 */
export function getRoutes(routes: TrimetRoute[], headingLevel: 2 | 3 = 2) {
  return map(routes, (route: TrimetRoute) => {
    return <RouteListItem route={route} headingLevel={headingLevel} />;
  });
}

/**
 * Shows every TriMet line, grouped into MAX, streetcar, WES and bus.
 *
 * Fetches the routes from the TriMet API when it mounts.
 */
export function AllLines() {
  const { t } = useTranslation();
  const [routes, setRoutes] = useState({});

  useEffect(() => {
    getAllRoutes().then((data: RouteDataResultSet) => {
      const routesDictionary = createRoutesDictionary(data.route);
      setRoutes(routesDictionary);
    });
  }, []);

  if (isEmpty(routes)) {
    return <Loading />;
  }

  const busLines = getBusLines(routes);
  const maxLines = getMaxLines(routes);
  const streetCarLines = getStreetCarLines(routes);
  const wesCommuterRail = getWesCommuterRail(routes);

  return (
    <div className="transit-container">
      <div className="line-detail-view-wrapper">
        <h2>
          <Trans
            t={t}
            i18nKey="lines.allLines.max"
            values={{ brand: SERVICE_BRANDS.max }}
            components={{ brand: <span translate="no" /> }}
          />
        </h2>
        <div className="transit-grid transit-grid-4">
          {getRoutes(maxLines, 3)}
        </div>
        <br />
        <h2 translate="no">{SERVICE_BRANDS.portlandStreetcar}</h2>
        <div className="transit-grid transit-grid-4">
          {getRoutes(streetCarLines, 3)}
        </div>
        <br />
        <h2>
          <Trans
            t={t}
            i18nKey="lines.allLines.wes"
            values={{ brand: SERVICE_BRANDS.wes }}
            components={{ brand: <span translate="no" /> }}
          />
        </h2>
        <div className="transit-grid transit-grid-4">
          {getRoutes(wesCommuterRail, 3)}
        </div>
        <br />
        <h2>{t("lines.allLines.bus")}</h2>
        <div className="transit-grid transit-grid-4">
          {getRoutes(busLines, 3)}
        </div>
      </div>
    </div>
  );
}
