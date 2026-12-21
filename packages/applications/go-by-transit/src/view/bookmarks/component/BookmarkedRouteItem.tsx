import { Button } from "@wintermuted/ui-react";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const data = <span translate="no" />;
  return (
    <li className="bookmark-stop-wrapper">
      <Link to={`/lines/${route.route}`}>
        {route.desc ? (
          <Trans
            i18nKey="bookmarks.routes.item"
            values={{ route: route.route, name: route.desc }}
            components={{ route: data, name: data }}
          />
        ) : (
          <Trans
            i18nKey="bookmarks.routes.itemUnnamed"
            values={{ route: route.route }}
            components={{ route: data }}
          />
        )}
      </Link>
      {onRemove && (
        <Button
          onClick={() => onRemove(route.route)}
          aria-label={t("bookmarks.routes.removeLabel", { route: route.route })}
        >
          {t("bookmarks.routes.remove")}
        </Button>
      )}
    </li>
  );
}
