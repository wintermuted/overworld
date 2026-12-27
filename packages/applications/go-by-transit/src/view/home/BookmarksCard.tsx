import {
  Card,
  CardBody,
  CardHeader,
  ListGroup,
  ListItem,
} from "@wintermuted/ui-react";
import { isEmpty, map } from "lodash";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import FontAwesome from "react-fontawesome";
import { Link } from "react-router";
import { StoredBookmarks } from "../../api/localstorage/bookmarks.localstorage";
import {
  StopData,
  StopLocation,
  TrimetRoute,
} from "../../api/trimet/interfaces/types";
import { getNearbyStops } from "../../api/trimet/stops";
import RouteIndicator from "../../component/route/RouteIndicator";

/** Props for {@link Bookmark}. */
interface BookmarkProps {
  /** The stop's location ID, used as the key in stored bookmarks. */
  index: string;
  /** The bookmarked stop. */
  bookmark: StopLocation;
}

/** Props for {@link BookmarkItem}. */
interface BookmarkItemProps {
  /** The stop's location ID, used as the key in stored bookmarks. */
  index: string;
  /** The bookmarked stop. */
  bookmark: StopLocation;
  /**
   * The stops near the bookmarked stop, with their routes. When `undefined`,
   * no route indicators are shown.
   */
  stopData: StopData;
}

/** Shows route indicators for the routes that serve each of the stops. */
function BookmarkItemRoutes({
  stopLocations,
}: {
  stopLocations: StopLocation[];
}) {
  return (
    <div>
      {stopLocations.map((stopLocation: StopLocation) => {
        return (
          <div key={stopLocation.id}>
            {(stopLocation.route ?? []).map((route: TrimetRoute) => {
              return <RouteIndicator key={route.route} routeId={route.route} />;
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Shows a bookmarked stop as a list item that links to the stop, with the
 * routes serving it.
 */
function BookmarkItem({ index, bookmark, stopData }: BookmarkItemProps) {
  return (
    <ListItem key={index}>
      <div
        className="transit-responsive-nowrap"
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <Link to={`/stop/${index}`} translate="no">
          {bookmark.desc}
        </Link>
        {stopData && (
          <div>
            <BookmarkItemRoutes stopLocations={stopData.location} />
          </div>
        )}
      </div>
    </ListItem>
  );
}

/**
 * Shows a bookmarked stop with its routes, which it loads by requesting the
 * stops within 50 feet of it. If they can't be loaded, only the stop is shown.
 */
function Bookmark({ index, bookmark }: BookmarkProps) {
  const { lat, lng } = bookmark;
  const [stopInfo, setStopInfo] = useState<StopData>();

  useEffect(() => {
    let active = true;
    setStopInfo(undefined);
    getNearbyStops({ coords: { latitude: lat, longitude: lng } }, 50)
      .then((result) => {
        if (active) setStopInfo(result);
      })
      .catch((error) => {
        console.warn("Could not load a bookmarked stop's routes.", error);
      });
    return () => {
      active = false;
    };
  }, [lat, lng]);

  return <BookmarkItem index={index} bookmark={bookmark} stopData={stopInfo} />;
}

/**
 * Renders a list item for each stored bookmark.
 *
 * @param bookmarks - The stored bookmarks, keyed by location ID.
 * @returns One element per bookmark.
 */
function getBookmarkedStops(bookmarks: StoredBookmarks) {
  return map(bookmarks, (bookmark: StopLocation, index) => {
    return <Bookmark key={index} index={index} bookmark={bookmark} />;
  });
}

/** Props for {@link BookmarksCard}. */
interface Props {
  /** The stops bookmarked in this browser, keyed by location ID. */
  bookmarks: StoredBookmarks;
}

/**
 * Shows a card listing the user's bookmarked stops, with a link to manage
 * them.
 */
function BookmarksCard({ bookmarks }: Props) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader as="h2" className="transit-h5-style">
        <FontAwesome name="bell" />
        {t("home.bookmarksCard.title")}
      </CardHeader>
      <CardBody>{t("home.bookmarksCard.body")}</CardBody>
      <ListGroup>{getBookmarkedStops(bookmarks)}</ListGroup>
      <CardBody>
        <Link to="/bookmarks">{t("home.bookmarksCard.manage")}</Link>
      </CardBody>
    </Card>
  );
}

export default BookmarksCard;
