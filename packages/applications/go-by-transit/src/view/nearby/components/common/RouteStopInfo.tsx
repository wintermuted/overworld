import { BookmarkToggle } from "@overworld/ui";
import type { RouteBookmark } from "@overworld/bookmarks";
import { Button, Tooltip } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { StopLocation } from "../../../../api/trimet/interfaces/types";
import {
  useBookmarkCommands,
  useBookmarks,
} from "../../../../state/bookmarks/BookmarksProvider";

/** Props for {@link RouteStopInfo}. */
interface StopInfoParams {
  /** The route's short destination sign. Not used. */
  shortSign: string;
  /** The stop the route departs from. */
  stopLocation: StopLocation;
  /** The route, to get directions along and to bookmark. */
  route: RouteBookmark;
  /** The route direction, `0` or `1`. */
  direction: number;
  /**
   * Whether to show a "From:" label and the stop's name as the link text.
   * When `false`, the link reads "View stop details". Defaults to `true`.
   */
  showFromLabel?: boolean;
}

/**
 * Shows a link to a stop on a route, with buttons to get directions from
 * that stop and to bookmark the route or remove its bookmark.
 */
export default function RouteStopInfo({
  stopLocation,
  route,
  direction,
  showFromLabel = true,
}: StopInfoParams) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { routes } = useBookmarks();
  const { bookmarkRoute, removeRoute } = useBookmarkCommands();
  const isBookmarked = Boolean(routes[route.route]);
  const bookmarkLabel = t("nearbyStops.routeStopInfo.bookmarkRoute");
  const removeLabel = t("nearbyStops.routeStopInfo.removeRouteBookmark");

  function handleGoClick() {
    const params = new URLSearchParams({
      route: String(route.route),
      direction: String(direction),
      from: String(stopLocation.id),
    });
    navigate(`/nearby/directions?${params}`);
  }

  return (
    <div className="transit-stop-actions">
      <small>
        {showFromLabel && (
          <strong>{t("nearbyStops.routeStopInfo.from")} </strong>
        )}
        <Link to={`/nearby/stops/${stopLocation.id}`}>
          {showFromLabel ? (
            <Trans
              t={t}
              i18nKey="nearbyStops.routeStopInfo.stopWithId"
              values={{ name: stopLocation.desc, id: stopLocation.id }}
              components={{
                name: <span translate="no" />,
                id: <span translate="no" />,
              }}
            />
          ) : (
            t("nearbyStops.routeStopInfo.viewStop")
          )}
        </Link>
      </small>
      <div
        className="transit-stop-action-buttons"
        role="group"
        aria-label={t("nearbyStops.routeStopInfo.actions")}
      >
        <Tooltip text={t("nearbyStops.routeStopInfo.goFromStop")}>
          <Button
            variant="primary"
            onClick={handleGoClick}
            aria-label={t("nearbyStops.routeStopInfo.goFromStop")}
          >
            <FontAwesome name="location-arrow" aria-hidden="true" />
            {t("nearbyStops.routeStopInfo.go")}
          </Button>
        </Tooltip>
        <Tooltip text={isBookmarked ? removeLabel : bookmarkLabel}>
          <BookmarkToggle
            variant="secondary"
            isBookmarked={isBookmarked}
            bookmarkLabel={bookmarkLabel}
            removeLabel={removeLabel}
            onClick={() =>
              isBookmarked ? removeRoute(route.route) : bookmarkRoute(route)
            }
          />
        </Tooltip>
      </div>
    </div>
  );
}
