/**
 * Returns whether the app should use fixture data instead of the TriMet API,
 * set with the `REACT_APP_USE_FIXTURE` environment variable.
 */
export function fixtureEnabled() {
  return (
    process.env.REACT_APP_USE_FIXTURE &&
    process.env.REACT_APP_USE_FIXTURE === "true"
  );
}

/**
 * Returns whether the app should use a fixed Portland location instead of the
 * device's, set with the `REACT_APP_USE_DEFAULT_PORTLAND_LOCATION` environment
 * variable.
 */
export function useDefaultPortlandLocation() {
  return (
    process.env.REACT_APP_USE_DEFAULT_PORTLAND_LOCATION &&
    process.env.REACT_APP_USE_DEFAULT_PORTLAND_LOCATION === "true"
  );
}
