import { isEmpty } from "lodash";
import React, { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { RouteDataResultSet } from "../../../api/trimet/interfaces/routes";
import { getAllRoutes } from "../../../api/trimet/routeConfig";
import { createRoutesDictionary } from "../routeDictionary";
import CollapsiblePane from "../../lineDetail/component/CollapsiblePane";
import { getBusLines, getRoutes } from "./AllLines";

/**
 * Shows the bus lines, with a note about frequent and 24-hour service.
 *
 * Fetches the routes from the TriMet API when it mounts, and shows nothing
 * until they load.
 */
export function BusLines() {
  const { t } = useTranslation();
  const [routes, setRoutes] = useState({});

  useEffect(() => {
    getAllRoutes().then((data: RouteDataResultSet) => {
      const routesDictionary = createRoutesDictionary(data.route);
      setRoutes(routesDictionary);
    });
  }, []);

  if (isEmpty(routes)) {
    return null;
  }

  const busLines = getBusLines(routes);

  return (
    <div className="transit-container">
      <CollapsiblePane
        title={t("lines.busLines.schedule")}
        open={true}
        className="route-detail-information-pane"
      >
        <p>
          <Trans
            t={t}
            i18nKey="lines.busLines.service"
            components={{ strong: <strong /> }}
          />
        </p>
      </CollapsiblePane>
      <br />
      <div className="transit-grid transit-grid-4">{getRoutes(busLines)}</div>
    </div>
  );
}
