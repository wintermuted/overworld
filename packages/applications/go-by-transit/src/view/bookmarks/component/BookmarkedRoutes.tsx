import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import { isEmpty } from "lodash";
import React from "react";
import { RouteBookmark } from "../../../api/localstorage/routeBookmarks";
import BookmarkedRouteItem from "./BookmarkedRouteItem";

/** Props for {@link BookmarkedRoutes}. */
interface Props {
  /** The bookmarked routes to list. */
  routes: RouteBookmark[];
  /** Called when the user removes a route, with the route number. */
  onRemove: (routeId: number) => void;
}

/** Shows a card listing the user's bookmarked routes. */
export default function BookmarkedRoutes({ routes, onRemove }: Props) {
  return (
    <Card>
      <CardHeader>Routes</CardHeader>
      <CardBody>
        {isEmpty(routes) ? (
          <p>Bookmark a route to see it here.</p>
        ) : (
          <ul>
            {routes.map(route => (
              <BookmarkedRouteItem
                key={route.route}
                route={route}
                onRemove={onRemove}
              />
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
