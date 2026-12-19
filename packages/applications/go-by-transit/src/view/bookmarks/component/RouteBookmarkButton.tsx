import { BookmarkToggle } from "@overworld/ui";
import React from "react";
import { TrimetRoute } from "../../../api/trimet/interfaces/routes";

/** Props for {@link RouteBookmarkButton}. */
interface Props {
  /** The route to bookmark or remove. */
  route: TrimetRoute;
  /** Whether the route is already bookmarked. */
  isBookmarked: boolean;
  /** An error to show under the button. When left out, none is shown. */
  error?: string;
  /** Called when the user bookmarks the route, with the route. */
  onBookmark: (route: TrimetRoute) => void;
  /** Called when the user removes the bookmark, with the route number. */
  onRemove: (routeId: number) => void;
}

/** Shows a button that bookmarks a route or removes its bookmark. */
export default function RouteBookmarkButton({
  route,
  isBookmarked,
  error,
  onBookmark,
  onRemove,
}: Props) {
  return (
    <div>
      <BookmarkToggle
        onClick={() =>
          isBookmarked ? onRemove(route.route) : onBookmark(route)
        }
        isBookmarked={isBookmarked}
        bookmarkLabel={`Bookmark Route ${route.route}`}
        removeLabel={`Remove Route ${route.route} bookmark`}
        showLabel
        showIcon={false}
      />
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
