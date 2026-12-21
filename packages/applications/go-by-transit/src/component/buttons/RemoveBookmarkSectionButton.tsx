import { Button } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";

/** Props for {@link RemoveBookmarkSectionButton}. */
interface RemoveBookmarkSectionButtonProps {
  /** Called when the user clicks the button and confirms the removal. */
  removeBookmarkSection: () => void;
}

/**
 * Asks the user to confirm with `question`, then calls `removeBookmarkSection`
 * if they do.
 */
function confirmDeletion(removeBookmarkSection, question: string) {
  if (window.confirm(question)) {
    removeBookmarkSection();
  }
}

/** Shows a button that removes a bookmark section after the user confirms. */
export const RemoveBookmarkSectionButton = ({
  removeBookmarkSection,
}: RemoveBookmarkSectionButtonProps) => {
  const { t } = useTranslation();
  return (
    <Button
      onClick={() =>
        confirmDeletion(
          removeBookmarkSection,
          t("buttons.confirmRemoveSection"),
        )
      }
      title={t("buttons.removeSection")}
    >
      <FontAwesome name="times-circle" />
    </Button>
  );
};
