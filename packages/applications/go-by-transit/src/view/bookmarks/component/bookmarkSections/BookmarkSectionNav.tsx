import React from "react";
import BookmarksInSectionSelectorContainer from "../../container/BookmarksInSectionSelectorContainer";
import RouteBookmarksInSectionSelectorContainer from "../../container/RouteBookmarksInSectionSelectorContainer";
import "./BookmarkSectionNav.css";
import BookmarkSectionNameControl from "./sectionName/BookmarkSectionNameControl";

/** Props for {@link BookmarkSectionNav}. */
interface BookmarkSectionNavProps {
  /** The section's name. */
  name: string;
  /** Called when the user deletes the section. */
  removeBookmarkSection: () => void;
  /** Whether the section's edit controls are shown. */
  editMode: boolean;
  /** Called when the user turns edit mode on or off. */
  toggleEditMode: () => void;
  /** Called when the user edits the section name, with the new name. */
  updateBookmarkSectionName: (bookmarkSectionName: string) => void;
  /** The section's ID. */
  bookmarkSectionId: number;
}

/**
 * Shows a bookmark section's header and, in edit mode, the pickers for the
 * stops and routes in the section.
 */
export const BookmarkSectionNav = ({
  removeBookmarkSection,
  name,
  editMode,
  updateBookmarkSectionName,
  toggleEditMode,
  bookmarkSectionId,
}: BookmarkSectionNavProps) => {
  return (
    <div className="bookmark-section-nav-wrapper">
      <BookmarkSectionNameControl
        editMode={editMode}
        name={name}
        removeBookmarkSection={removeBookmarkSection}
        toggleEditMode={toggleEditMode}
        updateBookmarkSectionName={updateBookmarkSectionName}
      />
      <div>
        {editMode && (
          <>
            <BookmarksInSectionSelectorContainer
              bookmarkSectionId={bookmarkSectionId}
            />
            <RouteBookmarksInSectionSelectorContainer
              bookmarkSectionId={bookmarkSectionId}
            />
          </>
        )}
      </div>
    </div>
  );
};
