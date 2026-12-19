import React, { Component } from "react";
import { StopLocation } from "../../../../../api/trimet/interfaces/types";
import BookmarksInSectionSelector from "./BookmarksInSectionSelector";

/** Props for {@link BookmarksInSectionSelectionHandler}. */
interface Props {
  /** The bookmarked stops already in the section. */
  bookmarksInSection: StopLocation[];
  /** All of the user's bookmarked stops, offered as options. */
  allBookmarks: StopLocation[];
  /**
   * Called when the user removes a stop from the section, with the section ID
   * and the stop's location ID.
   */
  removeBookmarkFromSection: (
    bookmarkSectionId: number,
    stopId: number
  ) => void;
  /**
   * Called when the user adds a stop to the section, with the section ID and
   * the stop's location ID.
   */
  addBookmarkToBookmarkSection: (
    bookmarkSectionId: number,
    stopId: number
  ) => void;
  /** Called when the user clears all stops, with the section ID. */
  removeAllBookmarksFromSection: (bookmarkSectionId: number) => void;
  /** The section's ID. */
  bookmarkSectionId: number;
}

/** The select change action for removing one selected option. */
export const REMOVE_VALUE = "remove-value";
/** The select change action for choosing an option. */
export const SELECT_OPTION = "select-option";
/** The select change action for removing the last option with Backspace. */
export const POP_VALUE = "pop-value";
/** The select change action for clearing every selected option. */
export const CLEAR = "clear";

/**
 * Shows a picker for the stops in a bookmark section and turns the user's
 * changes into add, remove and clear calls.
 */
export default class BookmarksInSectionSelectionHandler extends Component<
  Props
> {
  /** Renders the stop picker. */
  public render() {
    const { allBookmarks, bookmarksInSection, bookmarkSectionId } = this.props;
    const onChange = this.onChange.bind(this, bookmarkSectionId);

    return (
      <BookmarksInSectionSelector
        bookmarksInSection={bookmarksInSection}
        allBookmarks={allBookmarks}
        onChange={onChange}
      />
    );
  }

  private onChange(id, val, event) {
    switch (event.action) {
      case CLEAR:
        this.props.removeAllBookmarksFromSection(id);
        break;
      case REMOVE_VALUE:
      case POP_VALUE:
        this.props.removeBookmarkFromSection(id, event.removedValue.value);
        break;
      case SELECT_OPTION:
        this.props.addBookmarkToBookmarkSection(id, event.option.value);
        break;
    }
  }
}
