import { MultiSelect } from "@wintermuted/ui-react/select";
import React from "react";
import { StopLocation } from "../../../../../api/trimet/interfaces/types";
import { formatStopLocations } from "./sectionSelectorUtil";

/** Props for {@link BookmarksInSectionSelector}. */
interface Props {
  /** The bookmarked stops selected when the picker first renders. */
  bookmarksInSection: StopLocation[];
  /** All of the user's bookmarked stops, offered as options. */
  allBookmarks: StopLocation[];
  /**
   * Called when the selection changes, with the select's new value and change
   * event.
   */
  onChange: () => void;
}

/**
 * Shows a multi-select of bookmarked stops for a bookmark section. The
 * selection is set from `bookmarksInSection` only when it first renders.
 */
export default function BookmarksInSectionSelector({
  bookmarksInSection,
  allBookmarks,
  onChange
}: Props) {
  const defaultOptions = formatStopLocations(bookmarksInSection);
  const options = formatStopLocations(allBookmarks);

  return (
    <MultiSelect
      aria-label="Stops in this bookmark section"
      options={options}
      isMulti={true}
      defaultValue={defaultOptions}
      onChange={onChange}
    />
  );
}
