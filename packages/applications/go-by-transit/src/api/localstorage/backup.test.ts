import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  BACKUP_KEYS,
  BackupError,
  backupFileName,
  createBackup,
  readBackup,
  restoreBackup,
  summarizeBackup,
  type BackupProblem,
} from "./backup";

/** Every value the app saves as JSON, as a reader's browser might hold them. */
const JSON_VALUES: Record<string, unknown> = {
  BOOKMARKS: {
    8334: {
      id: 8334,
      locid: 8334,
      desc: "Pioneer Square South MAX Station",
      dir: "Eastbound",
      lat: 45.5185,
      lng: -122.6779,
    },
  },
  BOOKMARK_SECTIONS: {
    0: { name: "Commute", order: 0, bookmarkedStops: [8334] },
  },
  BOOKMARK_SHORTCUTS_V1: { home_location: 8334, home_commute: 100 },
  ROUTE_BOOKMARKS_V1: {
    version: 1,
    routes: { 100: { route: 100, desc: "MAX Blue Line", type: "R" } },
  },
  ROUTE_BOOKMARK_GROUPS_V1: { version: 1, groups: { 0: [100] } },
  "overworld:recent-journeys": [
    {
      from: { locid: 8334, desc: "Pioneer Square South MAX Station" },
      to: { locid: 7787, desc: "SW 6th & Madison" },
    },
  ],
  SAVED_PLACES_V1: [
    { id: "portland:park:1", name: "Alpha Park" },
    { id: "osm:skatepark:way:142991279" },
  ],
  TIME_FORMAT: { format: "24h" },
  TIMEZONE: { timezone: "utc" },
};
/** The values the app saves as text. */
const TEXT_VALUES: Record<string, string> = {
  language: "en",
  "wintermuted:theme": "dark",
};

/** Saves every value a backup covers, as the app would. */
function seed() {
  for (const [key, value] of Object.entries(JSON_VALUES))
    localStorage.setItem(key, JSON.stringify(value));
  for (const [key, value] of Object.entries(TEXT_VALUES))
    localStorage.setItem(key, value);
}

/** Returns a copy of everything in local storage. */
function storage() {
  return { ...localStorage };
}

/** Returns the error a function throws. */
function errorFrom(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("Expected an error.");
}

/** Returns a backup file's text with its parts replaced. */
function file(changes: Record<string, unknown> = {}) {
  return JSON.stringify({
    app: "overworld",
    schemaVersion: 1,
    exportedAt: "2026-12-28T18:30:00.000Z",
    data: { TIME_FORMAT: { format: "12h" } },
    ...changes,
  });
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

it("backs up every saved value, and restores the same data into empty storage", () => {
  seed();
  const saved = storage();
  const { backup, unreadable } = createBackup(new Date("2026-12-28T18:30:00Z"));

  expect(unreadable).toEqual([]);
  expect(backup).toEqual({
    app: "overworld",
    schemaVersion: 1,
    exportedAt: "2026-12-28T18:30:00.000Z",
    data: { ...JSON_VALUES, ...TEXT_VALUES },
  });
  expect(Object.keys(backup.data).sort()).toEqual([...BACKUP_KEYS].sort());

  localStorage.clear();
  restoreBackup(readBackup(JSON.stringify(backup, null, 2)));

  expect(storage()).toEqual(saved);
});

it("clears saved values the backup doesn't have, and leaves other keys alone", () => {
  seed();
  localStorage.setItem("another-app", "kept");

  restoreBackup(readBackup(file()));

  expect(storage()).toEqual({
    TIME_FORMAT: JSON.stringify({ format: "12h" }),
    "another-app": "kept",
  });
});

it.each<[string, string, BackupProblem]>([
  ["text that isn't JSON", "{", "notBackup"],
  ["JSON that isn't a backup", JSON.stringify({ bookmarks: [] }), "notBackup"],
  ["a list", "[]", "notBackup"],
  ["another app's backup", file({ app: "sub-killer" }), "otherApp"],
  ["a newer schema version", file({ schemaVersion: 2 }), "newerVersion"],
  ["schema version 0", file({ schemaVersion: 0 }), "damaged"],
  ["a date that isn't one", file({ exportedAt: "yesterday" }), "damaged"],
  ["data that isn't an object", file({ data: [] }), "damaged"],
  ["a key the app doesn't save", file({ data: { token: "x" } }), "damaged"],
  [
    "invalid route bookmarks",
    file({ data: { ROUTE_BOOKMARKS_V1: { version: 1, routes: { 5: {} } } } }),
    "damaged",
  ],
  [
    "a saved place in an unknown category",
    file({ data: { SAVED_PLACES_V1: [{ id: "nowhere:1" }] } }),
    "damaged",
  ],
  [
    "a collection without its stops",
    file({ data: { BOOKMARK_SECTIONS: { 0: { name: "Work" } } } }),
    "damaged",
  ],
  [
    "a collection saved under a key that isn't an ID",
    file({
      data: {
        BOOKMARK_SECTIONS: {
          commute: { name: "Commute", bookmarkedStops: [] },
        },
      },
    }),
    "damaged",
  ],
  [
    "a collection with a stop that isn't a location ID",
    file({
      data: {
        BOOKMARK_SECTIONS: { 0: { name: "Work", bookmarkedStops: [1.5] } },
      },
    }),
    "damaged",
  ],
  [
    "a stop whose name isn't text",
    file({
      data: { BOOKMARKS: { 8334: { id: 8334, desc: { bad: "value" } } } },
    }),
    "damaged",
  ],
  [
    "a stop saved under a key that isn't a location ID",
    file({
      data: { BOOKMARKS: { home: { id: 8334, desc: "Pioneer Square" } } },
    }),
    "damaged",
  ],
  [
    "a stop with an ID that isn't a number",
    file({
      data: { BOOKMARKS: { 8334: { locid: "8334", desc: "Pioneer Square" } } },
    }),
    "damaged",
  ],
  [
    "an unknown theme",
    file({ data: { "wintermuted:theme": "blue" } }),
    "damaged",
  ],
  [
    "a language that isn't a code",
    file({ data: { language: "<b>" } }),
    "damaged",
  ],
])("refuses %s without changing saved data", (_, text, problem) => {
  seed();
  const saved = storage();

  const error = errorFrom(() => readBackup(text));
  expect(error).toBeInstanceOf(BackupError);
  expect(error).toMatchObject({ problem });
  expect(storage()).toEqual(saved);
});

it("names the app that made another app's backup", () => {
  expect(
    errorFrom(() => readBackup(file({ app: "#2 sub-killer" }))),
  ).toMatchObject({ problem: "otherApp", app: "#2 sub-killer" });
});

it("leaves values the app can't read out of a backup and reports them", () => {
  seed();
  localStorage.setItem("BOOKMARKS", "{");
  localStorage.setItem("wintermuted:theme", "blue");

  const { backup, unreadable } = createBackup();

  expect(unreadable).toEqual(["BOOKMARKS", "wintermuted:theme"]);
  expect(backup.data).not.toHaveProperty("BOOKMARKS");
  expect(backup.data).not.toHaveProperty("wintermuted:theme");
  expect(() => readBackup(JSON.stringify(backup))).not.toThrow();
});

it("puts the old data back when storage fills up part-way through a restore", () => {
  seed();
  const saved = storage();
  const backup = readBackup(
    JSON.stringify(createBackup().backup).replace("Commute", "Errands"),
  );
  const setItem = Storage.prototype.setItem;
  let writes = 0;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key: string,
    value: string,
  ) {
    writes += 1;
    if (writes === 3) throw new DOMException("Full", "QuotaExceededError");
    setItem.call(this, key, value);
  });

  const error = errorFrom(() => restoreBackup(backup));
  vi.restoreAllMocks();
  expect(error).toBeInstanceOf(BackupError);
  expect(error).toMatchObject({ problem: "saveFailed" });
  expect(writes).toBeGreaterThan(3);
  expect(storage()).toEqual(saved);
});

it("puts the old data back when the restored values leave it too little room", () => {
  const stop = (desc: string) => ({ 8334: { id: 8334, locid: 8334, desc } });
  localStorage.setItem("BOOKMARKS", JSON.stringify(stop("x".repeat(600))));
  const saved = storage();
  const backup = readBackup(
    file({
      data: {
        BOOKMARKS: stop("Pioneer Square South"),
        BOOKMARK_SECTIONS: {
          0: { name: "y".repeat(800), bookmarkedStops: [8334] },
        },
        SAVED_PLACES_V1: [{ id: "portland:park:1", name: "z".repeat(300) }],
      },
    }),
  );
  // Storage that holds 1,200 characters of keys and values: the small
  // bookmark and the large collection fit, and the saved place doesn't.
  const setItem = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key: string,
    value: string,
  ) {
    let used = key.length + value.length;
    for (const [other, text] of Object.entries({ ...this }))
      if (other !== key) used += other.length + String(text).length;
    if (used > 1200) throw new DOMException("Full", "QuotaExceededError");
    setItem.call(this, key, value);
  });

  const error = errorFrom(() => restoreBackup(backup));
  vi.restoreAllMocks();
  expect(error).toMatchObject({ problem: "saveFailed" });
  expect(storage()).toEqual(saved);
});

it("counts what a backup holds for the review", () => {
  seed();
  expect(summarizeBackup(createBackup().backup)).toEqual({
    stops: 1,
    routes: 1,
    collections: 1,
    shortcuts: 2,
    places: 2,
    journeys: 1,
    settings: ["clock", "timeZone", "language", "theme"],
  });
  expect(summarizeBackup(readBackup(file({ data: {} })))).toEqual({
    stops: 0,
    routes: 0,
    collections: 0,
    shortcuts: 0,
    places: 0,
    journeys: 0,
    settings: [],
  });
});

it("names the file with the device's local date", () => {
  // 11:30 pm on Dec 27 in Portland, where the tests run, is Dec 28 in UTC.
  expect(backupFileName(new Date("2026-12-28T07:30:00Z"))).toBe(
    "overworld-backup-2026-12-27.json",
  );
});
