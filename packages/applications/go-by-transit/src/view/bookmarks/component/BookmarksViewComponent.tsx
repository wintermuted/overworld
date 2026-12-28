import React from "react";
import { useTranslation } from "react-i18next";
import type { BookmarkErrorCode } from "@overworld/bookmarks";
import { bookmarkErrorText } from "../../../i18n/errorText";

import { StopLocation } from "../../../api/trimet/interfaces/types";
import BookmarkSectionsContainer from "../container/BookmarkSectionsContainer";
import BookmarkedStops from "./BookmarkedStops";
import BookmarkedPlaces from "./BookmarkedPlaces";
import BookmarkedRoutesContainer from "../container/BookmarkedRoutesContainer";
import BookmarkShortcutsEditor from "./BookmarkShortcutsEditor";
import BackupRestore from "./BackupRestore";
import "./BookmarksViewComponent.css";

/** Props for {@link BookmarksViewComponent}. */
interface Props {
  /** The bookmarked stops. */
  bookmarks: StopLocation[];
  /**
   * The code of an error from loading or saving bookmarks, explained in an
   * alert at the top. When left out, no alert is shown.
   */
  routeBookmarkErrorCode?: BookmarkErrorCode;
}

/**
 * Shows the bookmarks page: bookmarked stops, saved places, bookmarked routes,
 * the Home and Work shortcuts, the bookmark sections, and backing up and
 * restoring everything the app saves.
 */
export default function BookmarksViewComponent(props: Props) {
  const { bookmarks, routeBookmarkErrorCode } = props;
  const { t } = useTranslation();

  return (
    <div id="bookmarks-view-container" className="transit-container">
      <br />
      {routeBookmarkErrorCode && (
        <p role="alert">{bookmarkErrorText(t, routeBookmarkErrorCode)}</p>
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
          <br />
          <BackupRestore />
        </div>
      </div>
    </div>
  );
}
