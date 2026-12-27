import { BookmarkError } from "./errors";
import {
  fetchStoredBookmarkSections,
  removeAllStoredBookmarksInSection,
  removeStoredBookmarkFromSection,
  removeStoredBookmarkSection,
  storeBookmarkSection,
  updateStoredBookmarkSection,
  updateStoredBookmarkSectionName,
} from "./sections";

beforeEach(() => localStorage.clear());

it("edits legacy saved sections in place without rewriting route groups", () => {
  localStorage.setItem(
    "BOOKMARK_SECTIONS",
    '{"1":{"name":"Commute","order":1,"bookmarkedStops":[123,456]}}',
  );
  const routeGroups = '{"1":[75]}';
  localStorage.setItem("ROUTE_BOOKMARK_GROUPS_V1", routeGroups);

  updateStoredBookmarkSection(1, 456);
  updateStoredBookmarkSection(1, 789);
  removeStoredBookmarkFromSection(1, 123);
  updateStoredBookmarkSectionName(1, "Weekdays");

  expect(JSON.parse(localStorage.getItem("BOOKMARK_SECTIONS")!)).toEqual({
    1: { name: "Weekdays", order: 1, bookmarkedStops: [456, 789] },
  });
  expect(localStorage.getItem("ROUTE_BOOKMARK_GROUPS_V1")).toBe(routeGroups);
});

it("creates sections on empty storage and clears a section without deleting it", () => {
  expect(fetchStoredBookmarkSections()).toEqual({});
  storeBookmarkSection(1, {
    bookmarkedStops: [123],
    name: "Commute",
    order: 1,
  });
  storeBookmarkSection(2, {
    bookmarkedStops: [456],
    name: "Weekend",
    order: 2,
  });
  removeAllStoredBookmarksInSection(1);
  removeStoredBookmarkSection(2);

  expect(fetchStoredBookmarkSections()).toEqual({
    1: { name: "Commute", order: 1, bookmarkedStops: [] },
  });
});

it.each([
  ["adding a stop", () => updateStoredBookmarkSection(9, 123)],
  ["removing a stop", () => removeStoredBookmarkFromSection(9, 123)],
  ["clearing the stops", () => removeAllStoredBookmarksInSection(9)],
  ["renaming", () => updateStoredBookmarkSectionName(9, "Weekend")],
])("rejects %s in a section that doesn't exist", (_action, change) => {
  const section = { bookmarkedStops: [123], name: "Commute", order: 1 };
  storeBookmarkSection(1, section);

  expect(change).toThrow(BookmarkError);
  expect(change).toThrow(expect.objectContaining({ code: "invalidInput" }));
  expect(fetchStoredBookmarkSections()).toEqual({ 1: section });
});

it("adds a stop with ID 0 once and removes it", () => {
  storeBookmarkSection(1, { bookmarkedStops: [], name: "Commute", order: 1 });
  updateStoredBookmarkSection(1, 0);
  updateStoredBookmarkSection(1, 0);
  expect(fetchStoredBookmarkSections()[1].bookmarkedStops).toEqual([0]);

  removeStoredBookmarkFromSection(1, 0);
  expect(fetchStoredBookmarkSections()[1].bookmarkedStops).toEqual([]);
});
