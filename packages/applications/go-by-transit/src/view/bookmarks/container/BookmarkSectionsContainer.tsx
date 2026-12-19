import React from "react";
import {
  useBookmarks,
  useBookmarkCommands,
} from "../../../state/bookmarks/BookmarksProvider";
import BookmarkSectionsComponent from "../component/bookmarkSections/BookmarkSectionsComponent";

/**
 * Shows the Collections area of the bookmarks page, using the bookmark
 * sections and new section name from the bookmarks store.
 */
export default function BookmarkSectionsContainer() {
  const { sections, sectionName } = useBookmarks();
  const commands = useBookmarkCommands();
  return (
    <BookmarkSectionsComponent
      bookmarkSectionName={sectionName}
      bookmarkSections={sections}
      onSectionNameUpdate={commands.setSectionName}
      createBookmarkSection={() => commands.createSection(sectionName)}
    />
  );
}
