import React from "react";
import { StopLocation } from "../../../api/trimet/interfaces/types";
import BookmarkButton from "../../../component/buttons/BookmarkButton";
import {
  useBookmarks,
  useBookmarkCommands,
} from "../../../state/bookmarks/BookmarksProvider";

/** Props for {@link StopBookmarkControlContainer}. */
interface Props {
  /** The stop's ID. */
  locationId: number;
  /** The stop to bookmark. */
  stopLocation: StopLocation;
  /** Whether to show a text label on the button. Defaults to `false`. */
  showLabel?: boolean;
}

/** Shows a button that bookmarks a stop, or removes its bookmark. */
export default function StopBookmarkControlContainer(props: Props) {
  const { stops } = useBookmarks();
  const commands = useBookmarkCommands();
  return (
    <BookmarkButton
      {...props}
      stopIsBookmarked={Boolean(stops[props.locationId])}
      onBookmarkClick={(stop, bookmarked) =>
        bookmarked
          ? commands.removeStop(stop.locid || stop.id)
          : commands.bookmarkStop(stop)
      }
    />
  );
}
