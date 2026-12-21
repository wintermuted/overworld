import { filter, includes, isEmpty, map } from "lodash";
import React, { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import {
  RouteDataResultSet,
  TrimetRoute,
} from "../../../api/trimet/interfaces/routes";
import { getAllRoutes } from "../../../api/trimet/routeConfig";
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

/** Returns a {@link RouteListItem} for each route. */
export function getRoutes(routes: TrimetRoute[]) {
  return map(routes, (route: TrimetRoute) => {
    return <RouteListItem route={route} />;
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
        <div className="transit-grid transit-grid-4">{getRoutes(maxLines)}</div>
        <br />
        <h2 translate="no">{SERVICE_BRANDS.portlandStreetcar}</h2>
        <div className="transit-grid transit-grid-4">
          {getRoutes(streetCarLines)}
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
          {getRoutes(wesCommuterRail)}
        </div>
        <br />
        <h2>{t("lines.allLines.bus")}</h2>
        <div className="transit-grid transit-grid-4">{getRoutes(busLines)}</div>
      </div>
    </div>
  );
}
