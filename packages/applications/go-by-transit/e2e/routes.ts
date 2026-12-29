/** A page of the app that the page checks load. */
export interface AppPage {
  /** The page's name in test titles. */
  name: string;
  /**
   * The route, relative to the app's base URL, such as `./` or `stops`, so it
   * keeps the base path the app is built for.
   */
  route: string;
  /**
   * The page's level-one heading to wait for before checking, for a page that
   * renders different content and is renamed once its data loads. Only the
   * English page checks use it.
   */
  readyHeading?: string;
}

/**
 * Every route in RootAppRoutes. The app has no sign-in, so all of them are
 * public. The accessibility check (accessibility.spec.ts) and the pseudo-locale
 * check (pseudo-locale.e2e.ts) both run over this list, so add a new page here.
 */
export const PAGES: AppPage[] = [
  { name: "Home", route: "./" },
  { name: "Stop catalog", route: "stops" },
  { name: "Trip planner", route: "planner" },
  { name: "Nearby", route: "nearby" },
  { name: "Nearby trip planner", route: "nearby/planner" },
  { name: "Nearby places", route: "nearby/places" },
  // Served from the app's own place data, so the details panel loads without stubs.
  {
    name: "Nearby place",
    route: "nearby/places/metro:library:albina-library",
    readyHeading: "Albina Library",
  },
  { name: "Nearby simple routes", route: "nearby/simple-routes" },
  { name: "Nearby simple route arrivals", route: "nearby/simple-routes/100" },
  { name: "Nearby directions", route: "nearby/directions" },
  { name: "Nearby direction arrivals", route: "nearby/directions/arrivals" },
  { name: "Nearby direction trip", route: "nearby/directions/trip" },
  { name: "Nearby stops", route: "nearby/stops" },
  { name: "Nearby stop", route: "nearby/stops/8334" },
  { name: "Nearby routes", route: "nearby/routes" },
  { name: "Nearby route", route: "nearby/routes/100" },
  { name: "Previous home page", route: "homepage-backup" },
  { name: "Stop", route: "stop/8334" },
  { name: "Lines", route: "lines" },
  { name: "All lines", route: "lines/all" },
  { name: "MAX lines", route: "lines/max" },
  { name: "Streetcar lines", route: "lines/streetcar" },
  { name: "Bus lines", route: "lines/bus" },
  { name: "WES line", route: "lines/wes" },
  { name: "Line", route: "lines/100" },
  { name: "Bookmarks", route: "bookmarks" },
];
