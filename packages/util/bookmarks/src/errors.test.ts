import { BookmarkError, bookmarkErrorCode } from "./errors";

describe("bookmark error codes", () => {
  it.each([
    [new BookmarkError("Bad route", "invalidInput"), "invalidInput"],
    [new SyntaxError("Unexpected token"), "corrupt"],
    [
      new DOMException("Quota exceeded", "QuotaExceededError"),
      "storageUnavailable",
    ],
    [new TypeError("Cannot read properties of undefined"), "unknown"],
    ["not an error", "unknown"],
  ])("maps %s to %s", (error, code) => {
    expect(bookmarkErrorCode(error)).toBe(code);
  });
});
