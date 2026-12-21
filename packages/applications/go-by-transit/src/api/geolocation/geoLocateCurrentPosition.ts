import {
  geoLocateCurrentPosition,
  useSharedDeviceLocation as useDeviceLocation,
} from "@overworld/geolocation";

export default geoLocateCurrentPosition;

/**
 * Returns the device location from the last successful geolocation lookup, as
 * `[longitude, latitude]`, or `undefined` if there is none or permission was
 * denied. Re-renders when the location changes.
 */
export function useSharedDeviceLocation() {
  return useDeviceLocation();
}
