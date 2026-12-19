import React from "react";
import {
  useBookmarks,
  useBookmarkCommands,
} from "../../../state/bookmarks/BookmarksProvider";
import StopLocationView from "../component/StopLocationView";

/** Props for {@link StopLocationViewContainer}. */
interface ReceivedProps {
  /** The TriMet location ID of the stop. */
  locationId: number;
}

/** Shows a stop's details, with its bookmark state from the bookmarks store. */
export default function StopLocationViewContainer(props: ReceivedProps) {
  const { stops } = useBookmarks();
  const commands = useBookmarkCommands();
  return (
    <StopLocationView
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
