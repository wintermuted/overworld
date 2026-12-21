import { Button } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";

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
  removeBookmarkFromSection,
}: Props) => {
  const { t } = useTranslation();
  const onClick = removeBookmarkFromSection
    ? removeBookmarkFromSection.bind(this, stopId)
    : undefined;

  return (
    <Button
      onClick={onClick}
      title={t("buttons.removeFromSection")}
      className="close-button"
    >
      <FontAwesome name="times-circle" />
    </Button>
  );
};
