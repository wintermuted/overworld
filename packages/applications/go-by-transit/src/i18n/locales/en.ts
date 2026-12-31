import bookmarks from "./en/bookmarks";
import errors from "./en/errors";
import home from "./en/home";
import lines from "./en/lines";
import nearbyDirections from "./en/nearbyDirections";
import nearbyPlaces from "./en/nearbyPlaces";
import nearbyStops from "./en/nearbyStops";
import planner from "./en/planner";
import stops from "./en/stops";

/**
 * The English catalog, the source every other language is translated from.
 * Group keys by the screen or component that shows them; each view area keeps
 * its text in its own module under `en/`.
 */
const en = {
  app: {
    name: "Go By Transit",
    loading: "Loading...",
  },
  // The notice that only the old address's last release shows, after the app moved to an address
  // of its own. <address> is the new address, such as go-by-transit.jnyeholt.io, linked; <backup>
  // links to Back up and restore. {{date}} is the last day, such as March 29, 2027.
  moved: {
    label: "$t(app.name) has moved",
    notice:
      "<title>$t(app.name) has moved to <address>{{address}}</address>.</title> Your bookmarks, saved places and settings stay in this browser, at this address. To keep them, <backup>back them up here</backup> and restore them at the new address. This address stops serving the app on {{date}}.",
  },
  pageTitle: {
    // The page's name, then the app's.
    format: "{{page}} | $t(app.name)",
    pages: {
      home: "Home",
      stops: "Stops",
      planner: "Plan a trip",
      nearby: "Nearby",
      nearbyPlanner: "Plan a trip nearby",
      nearbyPlaces: "Places nearby",
      // Until the place loads; then the title is its name.
      nearbyPlace: "Place nearby",
      nearbyRoutes: "Routes nearby",
      nearbyDirections: "Directions",
      nearbyTripTimes: "Trip times",
      nearbyTripDetails: "Trip details",
      nearbyStops: "Stops nearby",
      // Until the stop loads.
      stop: "Stop {{id}}",
      namedStop: "{{name}} ({{id}})",
      route: "Route {{id}}",
      previousHome: "Previous home page",
      lines: "Lines",
      allLines: "All lines",
      maxLines: "{{brand}} Light Rail",
      streetcarLines: "Streetcar lines",
      busLines: "Bus lines",
      wes: "{{brand}} Commuter Rail",
      // Until the line loads; then the title is its name.
      line: "Line {{id}}",
      bookmarks: "Bookmarks",
      notFound: "Page not found",
    },
    // A page's name as its main heading, where part of it isn't translated:
    // a stop's name in <name>, or a service's brand in <brand>.
    headings: {
      namedStop: "<name>{{name}}</name> ({{id}})",
      maxLines: "<brand>{{brand}}</brand> Light Rail",
      wes: "<brand>{{brand}}</brand> Commuter Rail",
    },
  },
  nav: {
    label: "Primary navigation",
    home: "Home",
    nearby: "Nearby",
    planner: "Plan a trip",
    stops: "Stops",
    lines: "Lines",
    bookmarks: "Bookmarks",
    menu: "Menu",
    close: "Close",
    closeMenu: "Close menu",
    timeSettings:
      "<hidden>Time display settings, current time </hidden><time>{{time}}</time>",
  },
  search: {
    hint: "Search every place category across Portland, regardless of map filters. Use Arrow Down or Tab to browse results. Escape closes search.",
    scope: "All categories, across Portland. Map filters stay unchanged.",
    allPlaces: "All places",
    prompt: "Search by name, category, address or source-listed type.",
    showing_one: "Showing {{shown}} of {{count}} place.",
    showing_other: "Showing {{shown}} of {{count}} places.",
    showingSoFar_one: "Showing {{shown}} of {{count}} place found so far.",
    showingSoFar_other: "Showing {{shown}} of {{count}} places found so far.",
    loading: "Loading the place catalog...",
    noneLoaded:
      "No matching places in the loaded categories. Retry unavailable categories above.",
    none: "No places match. Try another name, category or address.",
    showMore_one: "Show more places ({{count}} remaining)",
    showMore_other: "Show more places ({{count}} remaining)",
    results: "Matching places",
    // A search result's second line. <category /> is the place's category,
    // such as Libraries, and <address /> its street address, each with the
    // parts that match the search highlighted.
    categoryAndAddress: "<category /> / <address />",
    straightLine: "straight-line<hidden> from your shared location</hidden>",
  },
  footer: {
    label: "Footer navigation",
    apps: "Apps",
    source: "Source",
    releases: "Releases",
    accessibility: "Accessibility",
    useLightTheme: "Use light theme",
    useDarkTheme: "Use dark theme",
    lightTheme: "<hidden>Use </hidden>Light<hidden> theme</hidden>",
    darkTheme: "<hidden>Use </hidden>Dark<hidden> theme</hidden>",
    featureFlags: "Feature flags",
  },
  featureFlags: {
    title: "Feature flags",
    intro:
      "Experimental features are off by default. Changes apply immediately in this tab and reset on reload.",
    walking: "Enable walking estimates",
    walkingDescription:
      "Nearby sends your current location and stop coordinates, or the endpoints of trip-planner walking legs, to Mapbox to estimate walking distances and paths. GPS and mapped paths may be inaccurate; accessibility is not verified. Turning this off cancels requests and removes the walking path.",
  },
  // Every dialog's close button: its text, and the name screen readers give
  // it. Start the name with the text, so voice control finds the button by
  // what it shows.
  dialog: {
    close: "Close",
    closeLabel: "Close dialog",
  },
  home,
  stops,
  lines,
  planner,
  bookmarks,
  nearbyPlaces,
  nearbyStops,
  nearbyDirections,
  errors,
  buttons: {
    reloadArrivals: "Reload arrivals for stop",
    bookmarkStop: "Bookmark this stop",
    removeStopBookmark: "Remove stop bookmark",
    removeFromSection: "Remove bookmark from Bookmark Section",
    removeSection: "Remove Bookmark Section",
    confirmRemoveSection: "Are you sure you want to remove this section?",
  },
  routeInfo: {
    title: "Route Info",
    close: "Close",
    type: "Type: {{type}}",
    directions: "Directions:",
  },
  nearbyRouteDetails: "Nearby Route Details",
};

export default en;
