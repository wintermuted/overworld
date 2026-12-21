/**
 * Why reading or saving bookmarks failed:
 *
 * - `corrupt`: the saved data can't be read or has an unsupported format.
 * - `invalidInput`: a bookmark, ID or shortcut isn't valid.
 * - `storageUnavailable`: the browser refused to read or write local storage,
 *   such as when it's full or blocked.
 * - `unknown`: anything else.
 */
export type BookmarkErrorCode =
  | "corrupt"
  | "invalidInput"
  | "storageUnavailable"
  | "unknown";

/**
 * An error from reading or saving bookmarks. The message is English for logs;
 * show the user text for `code` instead.
 */
export class BookmarkError extends Error {
  /**
   * Creates a bookmark error.
   *
   * @param message - The English message, for logs.
   * @param code - Why reading or saving failed.
   */
  constructor(
    message: string,
    public readonly code: BookmarkErrorCode,
  ) {
    super(message);
    this.name = "BookmarkError";
    Object.setPrototypeOf(this, BookmarkError.prototype);
  }
}

/**
 * Returns the {@link BookmarkErrorCode} for an error caught while reading or
 * saving bookmarks.
 *
 * @returns The code of a {@link BookmarkError}; `corrupt` for a `SyntaxError`
 *   from parsing saved JSON; `storageUnavailable` for a `DOMException` from
 *   local storage; otherwise `unknown`.
 */
export function bookmarkErrorCode(error: unknown): BookmarkErrorCode {
  if (error instanceof BookmarkError) return error.code;
  if (error instanceof SyntaxError) return "corrupt";
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return "storageUnavailable";
  }
  return "unknown";
}
