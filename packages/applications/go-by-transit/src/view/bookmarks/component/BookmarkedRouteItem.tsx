import { Button } from "@wintermuted/ui-react";
import React from "react";
import { Link } from "react-router-dom";
import { RouteBookmark } from "../../../api/localstorage/routeBookmarks";

/** Props for {@link BookmarkedRouteItem}. */
interface Props {
  /** The bookmarked route to show. */
  route: RouteBookmark;
  /**
   * Called when the user clicks Remove, with the route number. When left out,
   * no Remove button is shown.
   */
  onRemove?: (routeId: number) => void;
}

/** Shows a bookmarked route as a list item that links to the route's page. */
export default function BookmarkedRouteItem({ route, onRemove }: Props) {
  return (
    <li className="bookmark-stop-wrapper">
      <Link to={`/lines/${route.route}`}>
        Route {route.route}: {route.desc || "Transit route"}
      </Link>
      {onRemove && (
        <Button
          onClick={() => onRemove(route.route)}
          aria-label={`Remove Route ${route.route} from bookmarks`}
        >
          Remove
        </Button>
      )}
    </li>
  );
}
