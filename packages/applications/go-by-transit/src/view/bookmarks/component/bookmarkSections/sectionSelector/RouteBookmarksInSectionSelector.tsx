import { MultiSelect } from "@overworld/ui/select";
import React from "react";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import { RouteBookmark } from "../../../../../api/localstorage/routeBookmarks";

/** The app's translate function. */
type Translate = TFunction;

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
 * @param t - Translates the option labels.
 * @param routes - The route bookmarks to convert.
 * @returns One option per route, with the route number as its value, the
 *   option's text as its label and the route's description as its name.
 */
function formatRoutes(t: Translate, routes: RouteBookmark[]) {
  return routes.map((route) => ({
    label: t("bookmarks.sections.routeOption", {
      route: route.route,
      name: route.desc,
    }),
    value: route.route,
    name: route.desc,
  }));
}

/** Shows a multi-select of bookmarked routes for a bookmark section. */
export default function RouteBookmarksInSectionSelector({
  routesInSection,
  allRoutes,
  onChange,
}: Props) {
  const { t } = useTranslation();
  return (
    <MultiSelect
      aria-label={t("bookmarks.sections.routes")}
      options={formatRoutes(t, allRoutes)}
      isMulti={true}
      value={formatRoutes(t, routesInSection)}
      onChange={onChange}
      formatOptionLabel={({ value, name }) => (
        <Trans
          i18nKey="bookmarks.sections.routeOptionShown"
          values={{ route: value, name }}
          components={{ name: <bdi translate="no" /> }}
        />
      )}
    />
  );
}
