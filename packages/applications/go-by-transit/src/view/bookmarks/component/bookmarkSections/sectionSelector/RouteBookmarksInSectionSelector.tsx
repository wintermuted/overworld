import { MultiSelect } from "@wintermuted/ui-react/select";
import React from "react";
import { RouteBookmark } from "../../../../../api/localstorage/routeBookmarks";

/** Props for {@link RouteBookmarksInSectionSelector}. */
interface Props {
  /** The bookmarked routes in the section, shown as selected. */
  routesInSection: RouteBookmark[];
  /** All of the user's bookmarked routes, offered as options. */
  allRoutes: RouteBookmark[];
  /**
   * Called when the selection changes, with the select's new value and change
   * event.
   */
  onChange: (value: any, event: any) => void;
}

/**
 * Converts route bookmarks into select options labeled with the route number
 * and description.
 *
 * @param routes - The route bookmarks to convert.
 * @returns One option per route, with the route number as its value.
 */
function formatRoutes(routes: RouteBookmark[]) {
  return routes.map(route => ({
    label: `Route ${route.route}: ${route.desc}`,
    value: route.route
  }));
}

/** Shows a multi-select of bookmarked routes for a bookmark section. */
export default function RouteBookmarksInSectionSelector({
  routesInSection,
  allRoutes,
  onChange
}: Props) {
  return (
    <MultiSelect
      aria-label="Routes in this bookmark section"
      options={formatRoutes(allRoutes)}
      isMulti={true}
      value={formatRoutes(routesInSection)}
      onChange={onChange}
    />
  );
}
