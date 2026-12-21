import { useSyncExternalStore } from "react";

let sharedDeviceLocation: readonly [number, number] | undefined;
const locationListeners = new Set<() => void>();
/** Returns the last known device location as `[longitude, latitude]`, or `undefined` if there is none. */
const getSharedDeviceLocation = () => sharedDeviceLocation;
/**
 * Registers a listener that is called whenever the shared device location changes.
 *
 * @param listener - Called with no arguments after each change.
 * @returns A function that removes the listener.
 */
const subscribeToDeviceLocation = (listener: () => void) => {
  locationListeners.add(listener);
  return () => {
    locationListeners.delete(listener);
  };
};
/**
 * Stores the device location shared by every {@link useSharedDeviceLocation} caller and notifies
 * their listeners.
 *
 * @param coordinates - The location as `[longitude, latitude]`. Leave it out to clear the location.
 */
function updateSharedDeviceLocation(coordinates?: readonly [number, number]) {
  sharedDeviceLocation = coordinates;
  locationListeners.forEach((listener) => listener());
}

/**
 * Returns the device location from the most recent successful {@link geoLocateCurrentPosition}
 * call, as `[longitude, latitude]`.
 *
 * The value is shared by every component that calls the hook. It is `undefined` before the first
 * successful lookup, after the user denies permission, and during server rendering.
 */
export function useSharedDeviceLocation() {
  return useSyncExternalStore(
    subscribeToDeviceLocation,
    getSharedDeviceLocation,
    () => undefined,
  );
}

/**
 * Asks the browser for the device's current position and shares it with
 * {@link useSharedDeviceLocation}.
 *
 * The lookup times out after 15 seconds. If the user denies permission, the shared location is
 * cleared.
 *
 * @returns A promise that resolves to the browser's position, or rejects with the browser's
 * `GeolocationPositionError`, or with an `Error` if the browser has no geolocation API.
 */
export function geoLocateCurrentPosition(): Promise<GeolocationPosition> {
  if (!navigator.geolocation) {
    return Promise.reject(new Error("Geolocation is unavailable."));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (location) => {
        updateSharedDeviceLocation([
          location.coords.longitude,
          location.coords.latitude,
        ]);
        resolve(location);
      },
      (error) => {
        if (error.code === 1) updateSharedDeviceLocation();
        reject(error);
      },
      { timeout: 15000 },
    );
  });
}
