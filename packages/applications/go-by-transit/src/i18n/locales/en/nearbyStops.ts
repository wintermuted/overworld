/** The English text for the nearby stop and route pages. */
const nearbyStops = {
  topNavBar: {
    title: "<data>{{id}}</data> to <data>{{sign}}</data>",
    titleText: "{{id}} to {{sign}}",
  },
  simpleArrival: {
    atStop: "at <name>{{name}}</name> (<id>{{id}}</id>)",
  },
  routeStopInfo: {
    from: "From:",
    stopWithId: "<name>{{name}}</name> (<id>{{id}}</id>)",
    viewStop: "View stop details",
    actions: "Stop actions",
    goFromStop: "Go from this stop",
    go: "Go",
    bookmarkRoute: "Bookmark this route",
  },
  stopInfo: {
    stopId: "StopID: <id>{{id}}</id>",
    filterLabel: "Filter departures by route",
    routesFailed: "Routes could not be loaded.",
    retryRoutes: "Retry routes",
    loadingRoutes: "Loading routes...",
    route: "Route {{route}}",
    namedRouteFilter:
      "<hidden>Route </hidden><route>{{route}}</route><hidden>: <name>{{name}}</name></hidden>",
    routeFilter: "<hidden>Route </hidden><route>{{route}}</route>",
    noRoutes: "No routes reported.",
  },
  stopsOnRoute: {
    updates: "Updates every 30 seconds",
    retry: "Retry",
    tryAgain: "Try again",
    refresh: "Refresh",
    error:
      "Some stop predictions could not be loaded or refreshed. Last received times are labeled; try again.",
    noTripId: "This departure has no trip ID; stop times are not reported.",
    repeatedStops: "Times for repeated stops cannot be matched reliably.",
    selectDeparture: "Select a departure",
    notReported: "Not reported",
    loading: "Loading...",
    unavailable: "Unavailable",
  },
  routeInfo: {
    title: "Route {{id}}",
    titleWithName: "Route {{id}}: <name>{{name}}</name>",
    close: "Close",
    loadFailed: "Route details could not be loaded.",
    retry: "Retry",
    loading: "Loading route details...",
    fullDetails: "View full route details, schedules and alerts",
    mapFailed:
      "Some route lines could not be loaded. Stop locations are still shown.",
    retryMap: "Retry map",
  },
  routes: {
    // A route filter option's text, for typing to filter and for screen
    // readers.
    option: "Route {{id}} — {{name}}",
    // The same option as shown, with <name> around the route or direction
    // name.
    optionShown: "Route {{id}} — <name>{{name}}</name>",
    routesGroup: "Routes",
    directionsGroup: "Directions",
    filterActive: "Filter ({{active, number}})",
    filter: "Filter",
    filters: "Route filters",
    filterLabel: "Filter by route or direction",
    filterPlaceholder: "All nearby routes",
    clearFilters: "Clear filters",
    loading: "Loading nearby routes…",
    empty: "No routes were found within this search area.",
    noMatches: "No nearby routes match these filters.",
    viewArrivals: "View arrivals",
    viewDetails: "View Route {{id}} details",
    details: "Route {{id}} details",
    detailsLabel: "Route details",
    invalidRoute: "Invalid route number in the link.",
    close: "Close",
    walkingLoading: "Calculating walking distances...",
    walkingFailed:
      "Walking estimates unavailable. {{reason}} Straight-line distances are labeled below.",
    walkingRetry: "Retry walking estimates",
    walkingRefresh: "Refresh walking estimates",
    sort: "Sort: {{sort}}",
    sorting: "Route sorting",
    sortBy: "Sort by",
    sortArrival: "Soonest arrival",
    sortWalking: "Nearest stop (walking)",
    sortStraightLine: "Nearest stop (straight-line)",
    sortRoute: "Route number",
    arrivalsLoading: "Loading nearby route arrivals…",
    arrivalsFailed: "Nearby arrivals could not be loaded.",
    retry: "Retry",
    noStops: "No stops were found within this search area.",
  },
  routeGroups: {
    viewArrivals: "View arrivals <arrow>›</arrow>",
    arrivals: "Nearby route arrivals",
    fxBus: "FX bus",
    busRoute: "Bus route",
    railRoute: "Rail route",
    streetcarRoute: "Streetcar route",
    aerialTramRoute: "Aerial tram route",
    route: "Route",
    stops: "Route {{route}}, <name>{{direction}}</name> stops",
    noArrivals: "No arrivals reported",
    stopId: "Stop {{id}}",
  },
  simpleRouteArrivals: {
    route: "Route",
    invalid: "Choose a valid route and direction from Routes.",
    loadingStops: "Loading route stops...",
    stopsFailed: "Could not load route stops.",
    tryAgain: "Try again",
    mapFailed: "Could not load the route line.",
    retryMap: "Retry map",
    from: "From",
    chooseStop: "Choose a stop on this route",
    stopOption: "{{name}} ({{id}})",
    chooseStopPrompt: "Choose a stop on this route and direction.",
    loadingDepartures: "Loading departures...",
    retryDepartures: "Retry departures",
    departuresFailed: "Could not load departures for this stop.",
    refreshFailed:
      "Could not refresh departures. Showing the last received departures.",
    refreshing: "Refreshing departures...",
    noDepartures: "No upcoming departures for this route at this stop.",
  },
  stops: {
    go: "Go<hidden> on route {{route}}, <name>{{direction}}</name>, from <name>{{stop}}</name> ({{id}})</hidden>",
    walkingOff:
      "Enable walking estimates in Feature flags to sort by walking distance.",
    walkingFailed:
      "Walking estimates unavailable. {{reason}} Stops are not ranked by walking distance.",
    walkingSorted: "Closest walk first; unavailable estimates last.",
  },
  stopArrivals: {
    departures: "Departures",
    groupBy: "Group by",
    groupNone: "None",
    groupRoute: "Route",
    route: "Route {{route}}",
    noSelectedDepartures: "No departures for the selected routes.",
    noDepartures: "No departures available.",
  },
  vehicles: {
    label: "Vehicle",
    choose: "Choose a vehicle",
    route: "Route {{route}}",
    bus: "Bus {{id}}",
    train: "Train {{id}}",
    details: "Vehicle details",
  },
  followedVehicle: {
    vehicle: "Following Vehicle",
    route: "Following Route {{route}}",
    title: "Following <data>{{name}}</data>",
  },
  walkingAccess: {
    title: "Walk to boarding stop",
    distanceUnavailable: "Distance unavailable",
    failed: "Could not load walking directions. {{reason}}",
    uncertain:
      "Mapbox could not match this location reliably to nearby walking paths.",
    pathShown: "The dashed green line shows the estimated walking path.",
    retry: "Retry walking directions",
    refresh: "Refresh walking directions",
  },
  stopsDetail: {
    title: "Stop {{id}}",
    loadFailed: "Could not load this stop's departures and location.",
    retry: "Retry stop",
    loading: "Loading stop...",
    planTrip: "Plan a trip to this stop",
    walkTitle: "Walk to stop",
  },
  stop: {
    loading: "Loading stop {{id}}...",
    loadFailed: "Unable to load arrivals for stop {{id}}. Please try again.",
    showingLast: "Showing the last received arrivals.",
    tryAgain: "Try again",
    routes: "Routes:",
    details: "Details",
    /**
     * A stop card's heading: TriMet's name and direction for the stop, such
     * as "Eastbound", and its distance, such as "0.3 mi".
     */
    heading: "<desc>{{desc}}</desc> – <dir>{{dir}}</dir> · {{distance}} away",
    /** A stop card's heading when TriMet gives the stop no direction. */
    headingNoDirection: "<desc>{{desc}}</desc> · {{distance}} away",
    routeDescription:
      "<desc>{{desc}}</desc><divider>-</divider><dir>{{dir}}</dir>",
  },
  routeAlerts: {
    loading: "Loading route alerts...",
    title: "Route {{id}} alerts",
    loadFailed: "Could not load alerts for this route. Try again.",
    empty: "No active alerts for this route.",
  },
};

export default nearbyStops;
