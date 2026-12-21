import type { TFunction } from "i18next";
import type { BookmarkErrorCode } from "@overworld/bookmarks";
import type { BookmarkShortcutsErrorCode } from "@overworld/bookmarks/react";
import type { SavedPlacesErrorCode } from "@overworld/places/savedPlaces";
import type { WalkingErrorCode } from "@overworld/routing";
import type { VehicleFeedMessageCode } from "@overworld/trimet-client/react";

/**
 * Returns the text that says why a walking estimate or route failed.
 *
 * @param t - The app's translate function.
 * @param code - The code from `@overworld/routing`.
 */
export function walkingErrorText(t: TFunction, code: WalkingErrorCode): string {
  switch (code) {
    case "invalidInput":
      return t("errors.walking.invalidInput");
    case "notConfigured":
      return t("errors.walking.notConfigured");
    case "network":
      return t("errors.walking.network");
    case "rateLimited":
      return t("errors.walking.rateLimited");
    case "rejected":
      return t("errors.walking.rejected");
    case "invalidResponse":
      return t("errors.walking.invalidResponse");
    case "unknown":
      return t("errors.walking.unknown");
  }
}

/**
 * Returns the text that tells the user about a vehicle feed's state.
 *
 * @param t - The app's translate function.
 * @param code - The feed's message code from `@overworld/trimet-client`.
 */
export function vehicleFeedMessageText(
  t: TFunction,
  code: VehicleFeedMessageCode,
): string {
  switch (code) {
    case "expired":
      return t("errors.vehicleFeed.expired");
    case "rejected":
      return t("errors.vehicleFeed.rejected");
    case "noRecentReport":
      return t("errors.vehicleFeed.noRecentReport");
    case "accessUnavailable":
      return t("errors.vehicleFeed.accessUnavailable");
    case "timedOut":
      return t("errors.vehicleFeed.timedOut");
    case "unavailable":
      return t("errors.vehicleFeed.unavailable");
    case "paused":
      return t("errors.vehicleFeed.paused");
  }
}

/**
 * Returns the text that says why bookmarks couldn't be read or saved.
 *
 * @param t - The app's translate function.
 * @param code - The code from `@overworld/bookmarks`.
 */
export function bookmarkErrorText(
  t: TFunction,
  code: BookmarkErrorCode,
): string {
  switch (code) {
    case "corrupt":
      return t("errors.bookmarks.corrupt");
    case "invalidInput":
      return t("errors.bookmarks.invalidInput");
    case "storageUnavailable":
      return t("errors.bookmarks.storageUnavailable");
    case "unknown":
      return t("errors.bookmarks.unknown");
  }
}

/**
 * Returns the text that says why the Home and Work shortcuts couldn't be read
 * or saved.
 *
 * @param t - The app's translate function.
 * @param code - The code from `@overworld/bookmarks/react`.
 */
export function bookmarkShortcutsErrorText(
  t: TFunction,
  code: BookmarkShortcutsErrorCode,
): string {
  switch (code) {
    case "readFailed":
      return t("errors.bookmarkShortcuts.readFailed");
    case "saveFailed":
      return t("errors.bookmarkShortcuts.saveFailed");
  }
}

/**
 * Returns the text that says why saved places couldn't be read or saved.
 *
 * @param t - The app's translate function.
 * @param code - The code from `@overworld/places/savedPlaces`.
 */
export function savedPlacesErrorText(
  t: TFunction,
  code: SavedPlacesErrorCode,
): string {
  switch (code) {
    case "readFailed":
      return t("errors.savedPlaces.readFailed");
    case "saveFailed":
      return t("errors.savedPlaces.saveFailed");
  }
}
