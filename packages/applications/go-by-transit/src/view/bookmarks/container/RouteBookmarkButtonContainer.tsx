import React from "react";
import type { TrimetRoute } from "../../../api/trimet/interfaces/routes";
import {
  useBookmarks,
  useBookmarkCommands,
  useBookmarkError,
} from "../../../state/bookmarks/BookmarksProvider";
import RouteBookmarkButton from "../component/RouteBookmarkButton";

/**
 * Shows a button that bookmarks `route` or removes its bookmark, saving the
 * change to the bookmarks store.
 */
export default function RouteBookmarkButtonContainer({
  route,
}: {
  route: TrimetRoute;
}) {
  const { routes } = useBookmarks();
  const commands = useBookmarkCommands();
  const errorCode = useBookmarkError("routes", "routeGroups");
  return (
    <RouteBookmarkButton
      route={route}
      errorCode={errorCode}
      isBookmarked={Boolean(routes[route.route])}
      onBookmark={commands.bookmarkRoute}
      onRemove={commands.removeRoute}
    />
  );
}
