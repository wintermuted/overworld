import { BookmarkToggle } from "@overworld/ui";
import React from "react";
import { useTranslation } from "react-i18next";
import { StopLocation } from "../../api/trimet/interfaces/types";

/**
 * Called when the user clicks a stop's bookmark button.
 *
 * @param stopLocation - The stop the button is for.
 * @param stopIsBookmarked - Whether the stop was bookmarked before the click.
 * @param event - The click event, when there is one.
 */
export type BookmarkClick = (
  stopLocation: StopLocation,
  stopIsBookmarked: boolean,
  event?: React.MouseEvent<HTMLButtonElement>,
) => void;

/** Props for {@link BookmarkButton}. */
interface Props {
  /** The stop to bookmark or unbookmark. */
  stopLocation: StopLocation;
  /** Called when the user clicks the button. */
  onBookmarkClick: BookmarkClick;
  /** Whether the stop is already bookmarked. */
  stopIsBookmarked: boolean;
  /** Whether to show a text label next to the icon. Defaults to `false`. */
  showLabel?: boolean;
}

/** Shows a toggle button that bookmarks a stop or removes its bookmark. */
export default function BookmarkButton({
  onBookmarkClick,
  stopLocation,
  stopIsBookmarked = false,
  showLabel = false,
}: Props) {
  const { t } = useTranslation();
  return (
    <BookmarkToggle
      onClick={(event) =>
        onBookmarkClick(stopLocation, stopIsBookmarked, event)
      }
      isBookmarked={stopIsBookmarked}
      bookmarkLabel={t("buttons.bookmarkStop")}
      removeLabel={t("buttons.removeStopBookmark")}
      showLabel={showLabel}
      variant="secondary"
    />
  );
}
