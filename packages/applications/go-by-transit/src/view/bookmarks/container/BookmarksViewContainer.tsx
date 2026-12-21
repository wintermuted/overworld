import React from "react";
import {
  useBookmarks,
  useBookmarkError,
} from "../../../state/bookmarks/BookmarksProvider";
import BookmarksViewComponent from "../component/BookmarksViewComponent";

/** Shows the bookmarks page with the user's bookmarks from the store. */
export default function BookmarksViewContainer() {
  const { stops } = useBookmarks();
  const errorCode = useBookmarkError();
  return (
    <BookmarksViewComponent
      bookmarks={Object.values(stops)}
      routeBookmarkErrorCode={errorCode}
    />
  );
}
