/** The English text for the home page and the previous home page. */
const home = {
  stopSearch: {
    planTripTo: "Plan a trip to {{name}}, stop {{id}}",
    arrivalsAt: "Arrivals at {{name}}, stop {{id}}",
    planTrip: "Plan a trip",
    arrivals: "Arrivals",
    browseStops: "Browse all stops",
    serviceAlerts: "Service alerts",
  },
  nearby: {
    title: "Nearby",
    intro:
      "Search stops without sharing your location. In Nearby, use your location or pick an area on the map.",
    routes: "Nearby routes",
    stops: "Nearby stops",
    showMap: "Preview Portland map",
    hideMap: "Hide map preview",
  },
  map: {
    label: "Portland area map preview",
    loading: "Loading the map preview…",
    unavailable:
      "The map preview is unavailable. You can still search stops or open Nearby.",
  },
  recent: {
    title: "Recent journeys",
    unavailable: "Recent journeys are unavailable on this device.",
    empty: "Trips you find in the planner appear here.",
    journey:
      "<from>{{fromName}}</from> ({{fromId}}) to <to>{{toName}}</to> ({{toId}})",
  },
  bookmarks: {
    title: "Bookmarks",
    shortcutsError: "Could not read Home and Work shortcuts on this device.",
    shortcut: "<strong>{{label}}:</strong> <name>{{name}}</name> ({{id}})",
    shortcutStop: "<strong>{{label}}:</strong> Stop ({{id}})",
    shortcutRoute: "<strong>{{label}}:</strong> Transit route ({{id}})",
    homeStop: "Home stop",
    workStop: "Work stop",
    homeCommute: "Home commute",
    workCommute: "Work commute",
    stop: "<name>{{name}}</name> ({{id}})",
    unnamedStop: "Stop ({{id}})",
    route: "Route {{id}}: <name>{{name}}</name>",
    unnamedRoute: "Route {{id}}: Transit route",
    empty: "No bookmarks yet. Save a stop or route to see it here.",
    manage: "Manage bookmarks",
  },
  alerts: {
    title: "Service alerts",
  },
  info: {
    title: "Welcome to Go By Transit",
    body: "Go By Transit is a web service that can be used to get useful information about the state of the Trimet Transit Service.",
  },
  bookmarksCard: {
    title: "Bookmarked Stops",
    body: "Your favourite stops.",
    manage: "Manage Bookmarks",
  },
};

export default home;
