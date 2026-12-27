import React from "react";
import { Trans } from "react-i18next";
import type { BookmarkSectionsProps } from "@overworld/bookmarks";
import "../BookmarksViewComponent.css";
import AddBookmarkSectionControl from "./AddBookmarkSectionControl";
import BookmarkSections from "./BookmarkSections";

/** Props for {@link BookmarkSectionsComponent}. */
interface Props {
  /** Called when the user edits the new section's name, with the name. */
  onSectionNameUpdate: (name: string) => void;
  /** The name entered for the new section. */
  bookmarkSectionName: string;
  /** Called when the user creates the new section. */
  createBookmarkSection: () => void;
  /** The user's bookmark sections, keyed by section ID. */
  bookmarkSections: BookmarkSectionsProps;
}

/**
 * Shows the Collections area of the bookmarks page: a form to create a
 * bookmark section and the existing sections.
 */
export default class BookmarkSectionsComponent extends React.Component<Props> {
  /** Renders the create form and the section list. */
  public render() {
    const {
      bookmarkSectionName,
      bookmarkSections,
      createBookmarkSection,
      onSectionNameUpdate,
    } = this.props;

    return (
      <div>
        <h2 style={{ fontSize: "1.5rem" }}>
          <Trans i18nKey="bookmarks.sections.title" />
        </h2>
        <AddBookmarkSectionControl
          bookmarkSectionName={bookmarkSectionName}
          createBookmarkSection={createBookmarkSection}
          onSectionNameUpdate={onSectionNameUpdate}
        />
        <BookmarkSections bookmarkSections={bookmarkSections} />
      </div>
    );
  }
}
