import { filter, find, omit } from "lodash";

/** A user-made section that groups stop bookmarks. */
export interface BookmarkSectionProps {
  /** The section's display name. */
  name: string;
  /** The section's position among the other sections. */
  order: number;
  /** The location IDs of the stops in the section. */
  bookmarkedStops: number[];
}

/** The saved bookmark sections, by section ID. */
export interface BookmarkSectionsProps {
  /** The section with an ID. */
  [id: number]: BookmarkSectionProps;
}

/** The local storage key for the saved bookmark sections. */
export const BOOKMARK_SECTIONS = "BOOKMARK_SECTIONS";

/**
 * Returns the bookmark sections saved in local storage, or an empty object if
 * there are none.
 *
 * @throws `SyntaxError` if the stored value is not valid JSON.
 */
export function fetchStoredBookmarkSections(): BookmarkSectionsProps {
  return JSON.parse(localStorage.getItem(BOOKMARK_SECTIONS) ?? "null") || {};
}

/** Saves all bookmark sections to local storage, replacing the old ones. */
function updateStoredBookmarkSections(bookmarkSections: BookmarkSectionsProps) {
  localStorage.setItem(BOOKMARK_SECTIONS, JSON.stringify(bookmarkSections));
}

/** Saves a bookmark section to local storage, replacing any with its ID. */
export function storeBookmarkSection(
  nextId: number,
  bookmarkSection: BookmarkSectionProps,
) {
  const bookmarkSections = fetchStoredBookmarkSections();

  bookmarkSections[nextId] = bookmarkSection;

  updateStoredBookmarkSections(bookmarkSections);
}

/** Deletes a bookmark section from local storage. */
export function removeStoredBookmarkSection(bookmarkSectionId: number) {
  const bookmarkSections = fetchStoredBookmarkSections();
  const updatedBookmarkSections = omit(bookmarkSections, bookmarkSectionId);

  updateStoredBookmarkSections(updatedBookmarkSections);
}

/**
 * Adds a stop to a saved bookmark section, if it isn't there already.
 *
 * @param bookmarkSectionId - The ID of the section. It must exist.
 * @param stopId - The location ID of the stop to add.
 */
export function updateStoredBookmarkSection(
  bookmarkSectionId: number,
  stopId: number,
) {
  const bookmarkSections = fetchStoredBookmarkSections();
  const bookmarkSection = bookmarkSections[bookmarkSectionId];
  const bookmarkInSection = find(
    bookmarkSection.bookmarkedStops,
    (stop) => stop === stopId,
  );

  if (!bookmarkInSection) {
    bookmarkSection.bookmarkedStops.push(stopId);
    updateStoredBookmarkSections(bookmarkSections);
  }
}

/**
 * Removes a stop from a saved bookmark section, if it is there.
 *
 * @param bookmarkSectionId - The ID of the section. It must exist.
 * @param stopId - The location ID of the stop to remove.
 */
export function removeStoredBookmarkFromSection(
  bookmarkSectionId: number,
  stopId: number,
) {
  const bookmarkSections = fetchStoredBookmarkSections();
  const bookmarkSection = bookmarkSections[bookmarkSectionId];
  const bookmarkSectionStops = bookmarkSection.bookmarkedStops;
  const bookmarkInSection = find(
    bookmarkSectionStops,
    (stop) => stop === stopId,
  );

  if (bookmarkInSection) {
    bookmarkSections[bookmarkSectionId].bookmarkedStops = filter(
      bookmarkSectionStops,
      (id) => id !== stopId,
    );

    updateStoredBookmarkSections(bookmarkSections);
  }
}

/** Removes every stop from a saved bookmark section, which must exist. */
export function removeAllStoredBookmarksInSection(bookmarkSectionId: number) {
  const bookmarkSections = fetchStoredBookmarkSections();
  const bookmarkSection = bookmarkSections[bookmarkSectionId];
  bookmarkSection.bookmarkedStops = [];

  updateStoredBookmarkSections(bookmarkSections);
}

/** Renames a saved bookmark section, which must exist. */
export function updateStoredBookmarkSectionName(
  bookmarkSectionId: number,
  bookmarkSectionName: string,
) {
  const bookmarkSections = fetchStoredBookmarkSections();
  const bookmarkSection = bookmarkSections[bookmarkSectionId];
  bookmarkSection.name = bookmarkSectionName;

  updateStoredBookmarkSections(bookmarkSections);
}
