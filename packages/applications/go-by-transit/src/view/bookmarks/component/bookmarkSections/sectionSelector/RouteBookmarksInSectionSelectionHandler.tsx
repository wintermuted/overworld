import React from "react";
import { RouteBookmark } from "../../../../../api/localstorage/routeBookmarks";
import RouteBookmarksInSectionSelector from "./RouteBookmarksInSectionSelector";

/** Props for {@link RouteBookmarksInSectionSelectionHandler}. */
interface Props {
  /** The section's ID. */
  bookmarkSectionId: number;
  /** The bookmarked routes in the section. */
  routesInSection: RouteBookmark[];
  /** All of the user's bookmarked routes, offered as options. */
  allRoutes: RouteBookmark[];
  /**
   * Called when the user adds a route to the section, with the section ID and
   * the route number.
   */
  addRouteToBookmarkSection: (
    bookmarkSectionId: number,
    routeId: number,
  ) => void;
  /**
   * Called when the user removes a route from the section, with the section ID
   * and the route number. Clearing the picker calls it once for each route.
   */
  removeRouteFromBookmarkSection: (
    bookmarkSectionId: number,
    routeId: number,
  ) => void;
}

/**
 * Shows a picker for the routes in a bookmark section and turns the user's
 * changes into add and remove calls.
 */
export default function RouteBookmarksInSectionSelectionHandler({
  bookmarkSectionId,
  routesInSection,
  allRoutes,
  addRouteToBookmarkSection,
  removeRouteFromBookmarkSection,
}: Props) {
  function onChange(_value, event) {
    if (event.action === "select-option") {
      addRouteToBookmarkSection(bookmarkSectionId, event.option.value);
    } else if (
      event.action === "remove-value" ||
      event.action === "pop-value"
    ) {
      removeRouteFromBookmarkSection(
        bookmarkSectionId,
        event.removedValue.value,
      );
    } else if (event.action === "clear") {
      routesInSection.forEach((route) =>
        removeRouteFromBookmarkSection(bookmarkSectionId, route.route),
      );
    }
  }

  return (
    <RouteBookmarksInSectionSelector
      routesInSection={routesInSection}
      allRoutes={allRoutes}
      onChange={onChange}
    />
  );
}
