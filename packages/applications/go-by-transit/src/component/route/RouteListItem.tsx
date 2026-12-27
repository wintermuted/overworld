import { Card, CardBody, CardText, CardTitle } from "@wintermuted/ui-react";
import { UserText } from "@overworld/ui";
import cx from "classnames";
import { isEmpty } from "lodash";
import React from "react";
import { NavLink } from "react-router";
import {
  BLUE_LINE_NUMBER,
  GREEN_LINE_NUMBER,
  ORANGE_LINE_NUMBER,
  RED_LINE_NUMBER,
  STREETCAR_A_LOOP,
  STREETCAR_B_LOOP,
  STREETCAR_CL_LINE_SHUTTLE,
  STREETCAR_S_LINE,
  YELLOW_LINE_NUMBER,
} from "../../api/trimet/constants";
import { TrimetRoute } from "../../api/trimet/interfaces/types";
import RouteIndicator from "./RouteIndicator";

/**
 * Returns the CSS classes for a route indicator, adding a color class for MAX
 * and streetcar lines.
 *
 * @param route - The TriMet route number.
 * @param className - Extra classes to include.
 */
export function getRouteIndicatorClassName(route: number, className: string) {
  const style = {
    "route-blue": route === BLUE_LINE_NUMBER,
    "route-cyan":
      route === STREETCAR_A_LOOP || route === STREETCAR_CL_LINE_SHUTTLE,
    "route-green": route === GREEN_LINE_NUMBER,
    "route-lightgreen": route === STREETCAR_S_LINE,
    "route-orange": route === ORANGE_LINE_NUMBER,
    "route-pink": route === STREETCAR_B_LOOP,
    "route-red": route === RED_LINE_NUMBER,
    "route-yellow": route === YELLOW_LINE_NUMBER,
  };

  return cx("nearby-route", className, style);
}

/** Props for {@link RouteListItem}. */
interface RouteListItemProps {
  /** The route to show. */
  route: TrimetRoute;
  /**
   * The level of the card's heading, which follows the headings before it on
   * the page. Defaults to 2.
   */
  headingLevel?: 2 | 3;
}

/**
 * Shows a card for a route with its badge, number and description, linked to
 * its line page. Shows nothing when the route is empty.
 */
export default function RouteListItem({
  route,
  headingLevel = 2,
}: RouteListItemProps) {
  if (isEmpty(route)) {
    return null;
  }

  const routeId = route.route;

  return (
    <div className="transit-column">
      <Card>
        <CardBody>
          <CardTitle
            as={headingLevel === 2 ? "h2" : "h3"}
            className="transit-h3-style"
          >
            <NavLink to={`/lines/${routeId}`}>
              <RouteIndicator routeId={routeId} verbose={true} linked={false} />
            </NavLink>
            {route.route}
          </CardTitle>
          <CardText>
            <UserText>{route.desc}</UserText>
          </CardText>
        </CardBody>
      </Card>
    </div>
  );
}
