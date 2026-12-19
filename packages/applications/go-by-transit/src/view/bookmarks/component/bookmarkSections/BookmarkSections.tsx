import { isEmpty } from "lodash";
import React from "react";
import { BookmarkSectionsProps } from "@overworld/bookmarks";
import BookmarkSectionContainer from "../../container/BookmarkSectionContainer";
import "./BookmarkSections.css";

/** Props for {@link BookmarkSections}. */
interface Props {
  /** The user's bookmark sections, keyed by section ID. */
  bookmarkSections: BookmarkSectionsProps;
}

/**
 * Shows each of the user's bookmark sections, or a prompt to add one when
 * there are none.
 */
export default function BookmarkSections({ bookmarkSections }: Props) {
  if (isEmpty(bookmarkSections)) {
    return (
      <div className="bookmark-section-message">
        Add a bookmark section to begin organizing bookmarks.
      </div>
    );
  }

  return (
    <div className="bookmark-section-list">
      {Object.keys(bookmarkSections).map((id) => (
        <BookmarkSectionContainer key={id} bookmarkSectionId={Number(id)} />
      ))}
    </div>
  );
}
