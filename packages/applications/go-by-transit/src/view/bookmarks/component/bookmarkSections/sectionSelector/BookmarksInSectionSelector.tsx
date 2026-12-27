import { MultiSelect, type MultiSelectProps } from "@overworld/ui/select";
import React from "react";
import { useTranslation } from "react-i18next";
import { StopLocation } from "../../../../../api/trimet/interfaces/types";
import { formatStopLocations, type StopOption } from "./sectionSelectorUtil";

/** Props for {@link BookmarksInSectionSelector}. */
interface Props {
  /** The bookmarked stops in the section, shown as selected. */
  bookmarksInSection: StopLocation[];
  /** All of the user's bookmarked stops, offered as options. */
  allBookmarks: StopLocation[];
  /**
   * Called when the selection changes, with the select's new value and change
   * event.
   */
  onChange: MultiSelectProps<StopOption>["onChange"];
}

/** Shows a multi-select of bookmarked stops for a bookmark section. */
export default function BookmarksInSectionSelector({
  bookmarksInSection,
  allBookmarks,
  onChange,
}: Props) {
  const { t } = useTranslation();

  return (
    <MultiSelect
      aria-label={t("bookmarks.sections.stops")}
      options={formatStopLocations(allBookmarks)}
      isMulti={true}
      value={formatStopLocations(bookmarksInSection)}
      onChange={onChange}
    />
  );
}
