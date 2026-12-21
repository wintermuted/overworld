import { Button, CardHeader } from "@wintermuted/ui-react";
import cx from "classnames";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { RemoveBookmarkSectionButton } from "../../../../../component/buttons/RemoveBookmarkSectionButton";
import EditSectionNameInput from "./EditSectionNameInput";

/**
 * Shows a button that turns a bookmark section's edit mode on or off. Takes
 * `editMode`, whether edit mode is on, and `onClick`, called when the user
 * clicks the button.
 */
function EditModeToggleButton({ onClick, editMode }) {
  const { t } = useTranslation();
  return (
    <Button
      onClick={onClick}
      aria-label={
        editMode
          ? t("bookmarks.sections.finishEditing")
          : t("bookmarks.sections.edit")
      }
      aria-pressed={editMode}
    >
      <FontAwesome name="edit" />
    </Button>
  );
}

/** Props for {@link BookmarkSectionNameControl}. */
interface Props {
  /** Whether the section's edit controls are shown. */
  editMode: boolean;
  /** The section's name. */
  name: string;
  /** Called when the user deletes the section. */
  removeBookmarkSection: () => void;
  /** Called when the user turns edit mode on or off. */
  toggleEditMode: () => void;
  /** Called when the user edits the section name, with the new name. */
  updateBookmarkSectionName: (bookmarkSectionName: string) => void;
}

/**
 * Shows a bookmark section's name and an edit button. In edit mode, the name
 * becomes an input and a delete button is shown.
 */
export default function BookmarkSectionNameControl({
  editMode,
  name,
  removeBookmarkSection,
  toggleEditMode,
  updateBookmarkSectionName,
}: Props) {
  return (
    <CardHeader
      className="transit-responsive-nowrap"
      style={{
        display: "flex",
        justifyContent: "space-between",
        flexWrap: "wrap",
        paddingTop: "1rem",
        paddingBottom: ".5rem",
        marginBottom: "1rem",
      }}
    >
      {editMode && (
        <EditSectionNameInput
          sectionName={name}
          updateBookmarkSectionName={updateBookmarkSectionName}
        />
      )}
      {!editMode && (
        <h3 style={{ fontSize: "1rem" }} translate="no">
          {name}
        </h3>
      )}
      {editMode && (
        <RemoveBookmarkSectionButton
          removeBookmarkSection={removeBookmarkSection}
        />
      )}
      <EditModeToggleButton editMode={editMode} onClick={toggleEditMode} />
    </CardHeader>
  );
}
