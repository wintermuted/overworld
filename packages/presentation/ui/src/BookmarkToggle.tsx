import { Button } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import "./BookmarkToggle.css";

/** Props for {@link BookmarkToggle}. */
export interface BookmarkToggleProps {
  /** Whether the item is currently bookmarked. */
  isBookmarked: boolean;
  /** The accessible label (and visible text) when the item isn't bookmarked. */
  bookmarkLabel: string;
  /** The accessible label (and visible text) when the item is bookmarked. */
  removeLabel: string;
  /** Called when the user clicks the button, with the click event. */
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  /** Whether to show the label as text. Defaults to `false`. */
  showLabel?: boolean;
  /** Whether to show the bookmark icon. Defaults to `true`. */
  showIcon?: boolean;
  /** Whether the button is disabled. Defaults to `false`. */
  disabled?: boolean;
  /** The button style. Uses the button's default style when left out. */
  variant?: React.ComponentProps<typeof Button>["variant"];
}

/** Shows a pressable button that bookmarks an item or removes its bookmark. */
export function BookmarkToggle({
  isBookmarked,
  bookmarkLabel,
  removeLabel,
  onClick,
  showLabel = false,
  showIcon = true,
  disabled = false,
  variant,
}: BookmarkToggleProps) {
  const label = isBookmarked ? removeLabel : bookmarkLabel;
  return (
    <Button
      onClick={onClick}
      className={showIcon ? "bookmark-button" : undefined}
      variant={variant}
      disabled={disabled}
      aria-pressed={isBookmarked}
      aria-label={label}
    >
      {showIcon && (
        <FontAwesome
          name="bookmark"
          className={isBookmarked ? "bookmarked" : "not-bookmarked"}
          aria-hidden="true"
        />
      )}
      {showLabel && <span>{label}</span>}
    </Button>
  );
}
