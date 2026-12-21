/**
 * The English text for error codes from the app's packages. Each group matches
 * a package's error code union, and `i18n/errorText.ts` maps each code to its
 * key.
 */
const errors = {
  walking: {
    invalidInput:
      "Walking routes need valid current-location and stop coordinates.",
    notConfigured: "Mapbox walking routing is not configured.",
    network:
      "Could not reach Mapbox walking routing. Check your connection and retry.",
    rateLimited: "Mapbox walking request limit reached. Wait before retrying.",
    rejected:
      "Mapbox refused the walking request. Check Mapbox routing access and token restrictions.",
    invalidResponse: "Mapbox returned walking routing data that can't be used.",
    unknown: "The walking route could not be loaded.",
  },
  vehicleFeed: {
    expired: "Some vehicle positions expired. Waiting for fresh reports.",
    rejected: "Some vehicle reports could not be displayed.",
    noRecentReport: "Some vehicles have no recent position report.",
    accessUnavailable: "Vehicle access is unavailable. Try again later.",
    timedOut: "Vehicle updates timed out. Retrying shortly.",
    unavailable: "Vehicle updates are unavailable. Retrying shortly.",
    paused: "Vehicle updates paused while this tab is hidden.",
  },
  bookmarks: {
    corrupt:
      "The bookmarks saved on this device are damaged or in an unsupported format.",
    invalidInput: "That bookmark is not valid.",
    storageUnavailable: "Browser storage is unavailable or full.",
    unknown: "Browser storage is unavailable.",
  },
  bookmarkShortcuts: {
    readFailed: "Could not read Home and Work shortcuts on this device.",
    saveFailed:
      "Could not save the shortcut. Check your browser storage and try again.",
  },
  savedPlaces: {
    readFailed:
      "Saved places could not be read on this device. Existing data has not been overwritten. Retry to read it again.",
    saveFailed:
      "Saved places could not be updated on this device. Your changes were not saved. Retry before trying again.",
  },
};

export default errors;
