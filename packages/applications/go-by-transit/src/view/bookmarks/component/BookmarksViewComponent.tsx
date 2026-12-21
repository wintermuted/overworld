import React from "react";

import { StopLocation } from "../../../api/trimet/interfaces/types";
import BookmarkSectionsContainer from "../container/BookmarkSectionsContainer";
import BookmarkedStops from "./BookmarkedStops";
import BookmarkedPlaces from "./BookmarkedPlaces";
import BookmarkedRoutesContainer from "../container/BookmarkedRoutesContainer";
import BookmarkShortcutsEditor from "./BookmarkShortcutsEditor";
import "./BookmarksViewComponent.css";

/** Props for {@link BookmarksViewComponent}. */
interface Props {
  /** The bookmarked stops. */
  bookmarks: StopLocation[];
  /**
   * The error from loading or saving bookmarks, shown as an alert at the top.
   * When left out, no alert is shown.
   */
  routeBookmarkError?: string;
}

/**
 * Shows the bookmarks page: bookmarked stops, saved places, bookmarked routes,
 * the Home and Work shortcuts and the bookmark sections.
 */
export default function BookmarksViewComponent(props: Props) {
  const { bookmarks, routeBookmarkError } = props;

  return (
    <div id="bookmarks-view-container" className="transit-container">
      <br />
      {routeBookmarkError && (
        <p role="alert" translate="no">
          {routeBookmarkError}
        </p>
      )}
      <div className="transit-columns">
        <div className="transit-column">
          <BookmarkedStops bookmarks={bookmarks} />
          <br />
          <BookmarkedPlaces />
          <br />
          <BookmarkedRoutesContainer />
        </div>
        <div className="transit-column">
          <BookmarkShortcutsEditor />
          <br />
          <BookmarkSectionsContainer />
        </div>
      </div>
    </div>
  );
}
