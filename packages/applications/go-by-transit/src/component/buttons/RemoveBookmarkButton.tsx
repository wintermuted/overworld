import { Button } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";

/** Props for {@link RemoveBookmarkButton}. */
interface Props {
  /** The ID of the bookmarked stop. */
  stopId: number;
  /** Called when the user clicks the button, with {@link Props.stopId}. */
  removeBookmarkFromSection: (stopId: number) => void;
}

/** Shows a button that removes a stop bookmark from a bookmark section. */
export const RemoveBookmarkButton = ({
  stopId,
  removeBookmarkFromSection
}: Props) => {
  const onClick = removeBookmarkFromSection
    ? removeBookmarkFromSection.bind(this, stopId)
    : undefined;

  return (
    <Button
      onClick={onClick}
      title="Remove bookmark from Bookmark Section"
      className="close-button"
    >
      <FontAwesome name="times-circle" />
    </Button>
  );
};
