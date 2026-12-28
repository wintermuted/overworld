import {
  BOOKMARKS,
  BOOKMARK_SECTIONS,
  BOOKMARK_SHORTCUTS,
  ROUTE_BOOKMARKS,
  ROUTE_BOOKMARK_GROUPS,
  SHORTCUTS,
  parseRouteBookmarkGroups,
  parseRouteBookmarks,
} from "@overworld/bookmarks";
import { LANGUAGE_STORAGE_KEY } from "@overworld/i18n";
import { RECENT_JOURNEYS_KEY } from "@overworld/journeys";
import {
  SAVED_PLACES_KEY,
  parseSavedPlaces,
} from "@overworld/places/savedPlaces";
import { TIME_FORMAT_KEY, TIMEZONE_KEY } from "@overworld/ui";

/** The app name every backup file carries: the repository's name. */
export const BACKUP_APP = "overworld";
/** The backup format's version: the one this app writes, and the newest it reads. */
export const BACKUP_SCHEMA_VERSION = 1;
/** The local storage key `@wintermuted/ui-react`'s `ThemeProvider` saves the theme in. */
export const THEME_KEY = "wintermuted:theme";
/**
 * The largest file read as a backup, in bytes: 10 MB. A browser keeps about 5 MB of local storage
 * for a site, so a larger file can't be one of this app's backups.
 */
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

/**
 * A backup file, in the format every wintermuted app shares, so a bridge page or support script can
 * read any app's backup.
 */
export interface Backup {
  /** The app that made the backup: {@link BACKUP_APP}. */
  app: string;
  /** The format's version: {@link BACKUP_SCHEMA_VERSION}. */
  schemaVersion: number;
  /** When the backup was made, in ISO 8601. */
  exportedAt: string;
  /**
   * Each value the app keeps in local storage, by its key. Values the app keeps as JSON are parsed;
   * the language and theme are text. Keys with nothing saved are left out.
   */
  data: Record<string, unknown>;
}

/**
 * Why a file can't be restored, or a restore failed:
 * - `notBackup`: it isn't JSON, or isn't a backup;
 * - `otherApp`: another app made it;
 * - `newerVersion`: it has a newer schema version than this app reads;
 * - `damaged`: it's this app's backup, but a value in it is invalid;
 * - `saveFailed`: the browser couldn't save its data, so nothing changed.
 */
export type BackupProblem =
  | "notBackup"
  | "otherApp"
  | "newerVersion"
  | "damaged"
  | "saveFailed";

/** An error that says why a backup can't be restored. Map its {@link BackupProblem} to text. */
export class BackupError extends Error {
  /** Why the backup can't be restored. */
  readonly problem: BackupProblem;
  /** The app that made the backup, for an `otherApp` problem. At most 100 characters. */
  readonly app?: string;

  /**
   * Creates an error for a problem with a backup.
   *
   * @param message - An English description, for logs.
   * @param problem - Why the backup can't be restored.
   * @param app - The app that made the backup, for an `otherApp` problem.
   */
  constructor(message: string, problem: BackupProblem, app?: string) {
    super(message);
    this.name = "BackupError";
    this.problem = problem;
    this.app = app?.slice(0, 100);
  }
}

/** Returns whether a value is a JSON object: not `null` and not an array. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Returns whether a value is a bookmark ID: a positive safe integer. */
function isBookmarkId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/**
 * Returns whether an object key is a whole number of at least `min`, as the IDs the app saves
 * bookmarks under are: collections from 0, and stops by their location ID from 1.
 */
function isIdKey(key: string, min: 0 | 1) {
  return (
    /^(0|[1-9]\d*)$/.test(key) &&
    Number.isSafeInteger(Number(key)) &&
    Number(key) >= min
  );
}

/**
 * Returns whether a value is a stop bookmark the app can show: each field the app reads, where
 * present, has the type it expects. Missing fields are allowed, as the app shows the stop without
 * them.
 */
function isStopBookmark(value: unknown) {
  if (!isRecord(value)) return false;
  const { desc, dir, lat, lng, locid, id, route } = value;
  return (
    (desc === undefined || typeof desc === "string") &&
    (dir === undefined || typeof dir === "string") &&
    [lat, lng].every(
      (degrees) => degrees === undefined || Number.isFinite(degrees),
    ) &&
    [locid, id].every(
      (stopId) => stopId === undefined || isBookmarkId(stopId),
    ) &&
    (route === undefined || Array.isArray(route))
  );
}

/** Returns a check that passes when `parse` accepts a value without throwing. */
function accepts(parse: (value: unknown) => unknown) {
  return (value: unknown) => {
    try {
      parse(value);
      return true;
    } catch {
      return false;
    }
  };
}

/** A local storage key a backup covers, and how its value is kept and checked. */
interface BackupEntry {
  /** The local storage key. */
  key: string;
  /** Whether the key holds JSON, which a backup keeps parsed, rather than text. */
  json: boolean;
  /** Returns whether a value can be restored: whether the app can read it from the key. */
  valid: (value: unknown) => boolean;
}

/**
 * Every local storage key the app saves the reader's data in, with the checks the app's readers
 * make. Values a reader skips without failing, such as a shortcut's unknown slot, pass.
 */
const ENTRIES: readonly BackupEntry[] = [
  {
    key: BOOKMARKS,
    json: true,
    valid: (value) =>
      value === null ||
      (isRecord(value) &&
        Object.entries(value).every(
          ([key, stop]) => isIdKey(key, 1) && isStopBookmark(stop),
        )),
  },
  {
    key: BOOKMARK_SECTIONS,
    json: true,
    valid: (value) =>
      value === null ||
      (isRecord(value) &&
        Object.entries(value).every(
          ([key, section]) =>
            isIdKey(key, 0) &&
            isRecord(section) &&
            typeof section.name === "string" &&
            (section.order === undefined || Number.isFinite(section.order)) &&
            Array.isArray(section.bookmarkedStops) &&
            section.bookmarkedStops.every(isBookmarkId),
        )),
  },
  { key: BOOKMARK_SHORTCUTS, json: true, valid: isRecord },
  { key: ROUTE_BOOKMARKS, json: true, valid: accepts(parseRouteBookmarks) },
  {
    key: ROUTE_BOOKMARK_GROUPS,
    json: true,
    valid: accepts(parseRouteBookmarkGroups),
  },
  { key: SAVED_PLACES_KEY, json: true, valid: accepts(parseSavedPlaces) },
  { key: RECENT_JOURNEYS_KEY, json: true, valid: Array.isArray },
  {
    key: TIME_FORMAT_KEY,
    json: true,
    valid: (value) =>
      isRecord(value) && (value.format === "12h" || value.format === "24h"),
  },
  {
    key: TIMEZONE_KEY,
    json: true,
    valid: (value) =>
      isRecord(value) &&
      ["default", "local", "utc"].includes(value.timezone as string),
  },
  {
    key: LANGUAGE_STORAGE_KEY,
    json: false,
    valid: (value) =>
      typeof value === "string" &&
      value.length <= 35 &&
      /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(value),
  },
  {
    key: THEME_KEY,
    json: false,
    valid: (value) =>
      value === "system" || value === "light" || value === "dark",
  },
];

/** The local storage keys a backup covers. */
export const BACKUP_KEYS = ENTRIES.map(({ key }) => key);

/** A new backup, and the keys whose saved values couldn't be read and are left out of it. */
export interface CreatedBackup {
  /** The backup. */
  backup: Backup;
  /** The local storage keys whose values the app can't read, which the backup leaves out. */
  unreadable: string[];
}

/**
 * Makes a backup of everything the app keeps in local storage for the reader.
 *
 * @param now - The time to record as the backup's `exportedAt`.
 * @throws `DOMException` if local storage can't be read.
 */
export function createBackup(now = new Date()): CreatedBackup {
  const data: Record<string, unknown> = {};
  const unreadable: string[] = [];
  for (const { key, json, valid } of ENTRIES) {
    const stored = localStorage.getItem(key);
    if (stored === null) continue;
    let value: unknown = stored;
    if (json) {
      try {
        value = JSON.parse(stored);
      } catch {
        unreadable.push(key);
        continue;
      }
    }
    if (valid(value)) data[key] = value;
    else unreadable.push(key);
  }
  return {
    backup: {
      app: BACKUP_APP,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: now.toISOString(),
      data,
    },
    unreadable,
  };
}

/**
 * Returns the name a backup made on a date downloads as, such as
 * `overworld-backup-2026-12-28.json`, with the device's local date.
 */
export function backupFileName(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${BACKUP_APP}-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/**
 * Reads and checks a backup file's text. Changes nothing.
 *
 * @throws `BackupError` (`notBackup`) if the text isn't JSON or isn't a backup.
 * @throws `BackupError` (`otherApp`) if another app made the backup.
 * @throws `BackupError` (`newerVersion`) if the backup's schema version is newer than
 *   {@link BACKUP_SCHEMA_VERSION}.
 * @throws `BackupError` (`damaged`) if the date, a key or a value is invalid.
 */
export function readBackup(text: string): Backup {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new BackupError("The file isn't JSON.", "notBackup");
  }
  if (
    !isRecord(file) ||
    typeof file.app !== "string" ||
    typeof file.schemaVersion !== "number"
  ) {
    throw new BackupError("The file isn't a backup.", "notBackup");
  }
  if (file.app !== BACKUP_APP) {
    throw new BackupError("Another app made the backup.", "otherApp", file.app);
  }
  if (file.schemaVersion > BACKUP_SCHEMA_VERSION) {
    throw new BackupError(
      `The backup's schema version, ${file.schemaVersion}, is newer than ${BACKUP_SCHEMA_VERSION}.`,
      "newerVersion",
    );
  }
  const { schemaVersion, exportedAt, data } = file;
  if (
    schemaVersion !== BACKUP_SCHEMA_VERSION ||
    typeof exportedAt !== "string" ||
    Number.isNaN(Date.parse(exportedAt)) ||
    !isRecord(data)
  ) {
    throw new BackupError("The backup's format is invalid.", "damaged");
  }
  for (const [key, value] of Object.entries(data)) {
    const entry = ENTRIES.find((candidate) => candidate.key === key);
    if (!entry || !entry.valid(value)) {
      throw new BackupError(`The backup's ${key} value is invalid.`, "damaged");
    }
  }
  return { app: BACKUP_APP, schemaVersion, exportedAt, data };
}

/**
 * Replaces everything the app keeps in local storage for the reader with a backup's data. Keys the
 * backup doesn't have are cleared. Reload the page afterwards, so every part of the app reads the
 * restored data.
 *
 * @param backup - A backup that {@link readBackup} returned.
 * @throws `BackupError` (`saveFailed`) if local storage can't be written, such as when it's full.
 *   The old data is put back first.
 */
export function restoreBackup(backup: Backup) {
  let previous: [string, string | null][] | undefined;
  try {
    previous = BACKUP_KEYS.map((key) => [key, localStorage.getItem(key)]);
    // Clear every key first, so the backup's values have as much room as possible.
    for (const key of BACKUP_KEYS) localStorage.removeItem(key);
    for (const { key, json } of ENTRIES) {
      if (!Object.hasOwn(backup.data, key)) continue;
      const value = backup.data[key];
      localStorage.setItem(key, json ? JSON.stringify(value) : String(value));
    }
  } catch (error) {
    if (previous) {
      // Clear what the restore wrote first, so the old values get back the room they had.
      for (const key of BACKUP_KEYS) {
        try {
          localStorage.removeItem(key);
        } catch {
          // Keep clearing the other keys.
        }
      }
      for (const [key, value] of previous) {
        if (value === null) continue;
        try {
          localStorage.setItem(key, value);
        } catch {
          // Keep putting back the other keys.
        }
      }
    }
    throw new BackupError(
      `The backup couldn't be saved: ${String(error)}`,
      "saveFailed",
    );
  }
}

/** A setting a backup can hold. */
export type BackupSetting = "clock" | "timeZone" | "language" | "theme";

/** What a backup holds, for the reader to review before restoring it. */
export interface BackupSummary {
  /** The number of bookmarked stops. */
  stops: number;
  /** The number of bookmarked routes. */
  routes: number;
  /** The number of collections, the bookmark sections. */
  collections: number;
  /** The number of Home and Work shortcuts that are set. */
  shortcuts: number;
  /** The number of saved places. */
  places: number;
  /** The number of recent trips. */
  journeys: number;
  /** The settings the backup has, in a fixed order. */
  settings: BackupSetting[];
}

/** Returns the number of entries in a JSON object or array, or 0 for any other value. */
function size(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  return isRecord(value) ? Object.keys(value).length : 0;
}

/**
 * Returns what a backup holds.
 *
 * @param backup - A backup that {@link readBackup} returned.
 */
export function summarizeBackup({ data }: Backup): BackupSummary {
  const shortcuts = data[BOOKMARK_SHORTCUTS];
  const settings: [BackupSetting, string][] = [
    ["clock", TIME_FORMAT_KEY],
    ["timeZone", TIMEZONE_KEY],
    ["language", LANGUAGE_STORAGE_KEY],
    ["theme", THEME_KEY],
  ];
  return {
    stops: size(data[BOOKMARKS]),
    routes: data[ROUTE_BOOKMARKS]
      ? size(parseRouteBookmarks(data[ROUTE_BOOKMARKS]))
      : 0,
    collections: size(data[BOOKMARK_SECTIONS]),
    shortcuts: isRecord(shortcuts)
      ? SHORTCUTS.filter(({ key }) => isBookmarkId(shortcuts[key])).length
      : 0,
    places: size(data[SAVED_PLACES_KEY]),
    journeys: size(data[RECENT_JOURNEYS_KEY]),
    settings: settings
      .filter(([, key]) => Object.hasOwn(data, key))
      .map(([setting]) => setting),
  };
}
