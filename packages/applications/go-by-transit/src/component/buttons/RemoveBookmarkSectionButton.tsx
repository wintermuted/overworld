import { Button } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";

/** Props for {@link RemoveBookmarkSectionButton}. */
interface RemoveBookmarkSectionButtonProps {
  /** Called when the user clicks the button and confirms the removal. */
  removeBookmarkSection: () => void;
}

/** Asks the user to confirm, then calls `removeBookmarkSection` if they do. */
function confirmDeletion(removeBookmarkSection) {
  if (window.confirm("Are you sure you want to remove this section?")) {
    removeBookmarkSection();
  }
}

/** Shows a button that removes a bookmark section after the user confirms. */
export const RemoveBookmarkSectionButton = ({
  removeBookmarkSection
}: RemoveBookmarkSectionButtonProps) => {
  return (
    <Button
      onClick={confirmDeletion.bind(this, removeBookmarkSection)}
      title="Remove Bookmark Section"
    >
      <FontAwesome name="times-circle" />
    </Button>
  );
};
