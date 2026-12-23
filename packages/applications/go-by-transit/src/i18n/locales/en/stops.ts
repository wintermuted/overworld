/** The English text for the stop catalog, a stop's page and its arrivals. */
const stops = {
  catalog: {
    title: "Stops",
    summary: "{{stops}} across {{routes}}",
    uniqueStops_one: "{{count, number}} unique stop",
    uniqueStops_other: "{{count, number}} unique stops",
    routes_one: "{{count, number}} route",
    routes_other: "{{count, number}} routes",
    refresh: "Refresh stops",
    searchLabel: "Search stops by name or ID",
    refreshing: "Refreshing the TriMet stop catalog...",
    loading: "Loading TriMet stops...",
    loadFailed: "Could not load the TriMet stop catalog.",
    previousResults: "The previously loaded results are still available.",
    checkConnection: "Check your connection and try again.",
    partial: {
      title: "Partial catalog.",
      omittedDirections_one:
        "TriMet omitted stop lists for {{count, number}} route direction.",
      omittedDirections_other:
        "TriMet omitted stop lists for {{count, number}} route directions.",
      missingRoutes_one:
        "Direction data is missing for {{count, number}} route.",
      missingRoutes_other:
        "Direction data is missing for {{count, number}} routes.",
      affectedRoutes: "Affected routes: <routes>{{routes}}</routes>.",
      invalidStops_one: "{{count, number}} invalid stop record was skipped.",
      invalidStops_other:
        "{{count, number}} invalid stop records were skipped.",
      incomplete: "Search results may be incomplete.",
    },
    received:
      "Received from TriMet <time>{{time}}</time>. The source response does not provide an update timestamp.",
    receivedTime: "{{date}}, {{time}}",
    empty: "No stops are available in this TriMet route configuration.",
    results: "Search results",
    matches_one: "{{count, number}} matching stop",
    matches_other: "{{count, number}} matching stops",
    noMatches: "No stops match. Try another name or stop ID.",
    showingFirst:
      "Showing the first {{max, number}} matches. Refine your search to see fewer results.",
    stopId: "Stop <id>{{id}}</id>",
    prompt: "Enter a stop name or ID to search.",
    about: "About coverage and freshness",
    aboutText:
      "This directory is built from TriMet RouteConfig stop lists for the routes and directions returned by the current service configuration. It is not a separately verified inventory of every physical stop. TriMet does not include a source-update timestamp or freshness guarantee in this response; the time above is when this browser received it.",
  },
  stop: {
    addBookmark: "Add Bookmark",
    removeBookmark: "Remove Bookmark",
    map: "Map",
    loadFailed: "Could not load the arrivals for stop {{id}}.",
    retry: "Try again",
    info: {
      title: "Info",
      id: "ID:",
      direction: "Direction:",
      queried: "Queried:",
      latLng: "Lat / Lng:",
      passengerCode: "Passenger Code:",
    },
    routesNav: "Stop routes",
    allRoutes: "All",
    table: {
      label: "Arrivals at this stop",
      routeNumber: "Route number",
      route: "Route",
      arrivingIn: "Arriving In",
      earlyLate: "Early / Late by",
      times: "Scheduled / Estimated Arrivals",
      distance: "Distance to stop",
    },
  },
  arrivals: {
    loading: "Loading arrivals...",
    none: "No arrivals available.",
  },
};

export default stops;
