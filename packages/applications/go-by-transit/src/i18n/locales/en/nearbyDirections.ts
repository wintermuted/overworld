/** The English text for the nearby trip planner and directions pages. */
const nearbyDirections = {
  shared: {
    boardAt: "Board at",
    getOffAt: "Get off at",
    stopWithId: "<name>{{name}}</name> (<id>{{id}}</id>)",
    toStop: "To <data>{{stop}}</data>",
    tryAgain: "Try again",
    tripTimes: "Trip times",
    tripDetails: "Trip details",
    chooseDestination: "Choose a destination",
    retryMap: "Retry map",
  },
  directions: {
    chooseRoute: "Choose a route and direction from Routes to get started.",
    loadingStops: "Loading route stops...",
    loadError: "Could not load stops for this route and direction.",
    chooseStopsForTimes:
      "Choose a boarding stop and a downstream destination to view trip times.",
    chooseStops: "Choose stops",
    chooseDeparture: "Choose a departure to view its trip.",
    chooseTrip: "Choose a trip",
    mapErrorTimes:
      "Could not load the route line. Trip times are still available.",
    mapErrorStops:
      "Could not load the route line. Your stop selections are still available.",
    noBoardingStop:
      "Go back to select a boarding stop on this route and direction.",
    changeBoardingStop: "Go back to change boarding stop",
    destinationHint: "Stops ahead of your boarding stop, in route order.",
    lastStop:
      "This is the last stop in this direction. Go back to choose an earlier boarding stop.",
    destinationAfterBoarding: "Choose a destination after your boarding stop.",
    stopsTo_one: "{{count}} stop to <name>{{name}}</name>.",
    stopsTo_other: "{{count}} stops to <name>{{name}}</name>.",
    viewArrivals: "View destination arrivals",
  },
  destinationPicker: {
    search: "Search stops or routes",
    loadingRoutes: "Loading other routes serving these stops...",
    routesError: "Could not load other routes. You can still select a stop.",
    retryRoutes: "Retry routes",
    stop: "Stop <id>{{id}}</id>",
    selectedStop: "Stop <id>{{id}}</id> - Selected",
    otherRoutes: "Other routes: ",
    noOtherRoutes: "None reported at this stop",
    noMatches: "No stops match. Try another stop name, number, or route.",
  },
  tripTimes: {
    heading: "Departure and arrival times",
    tripId: "Trip <id>{{id}}</id>",
    tripIdMissing: "Trip ID not reported",
    arrivalNotReported: "Arrival not reported",
    estimated: "Estimated",
    scheduled: "Scheduled",
    statusOnDay: "{{status}} · <day>{{day}}</day>",
    underDuration: "<{{duration}}",
    travelTimeUnavailable: "Travel time unavailable",
    ride: "<duration></duration> ride",
    rideHidden: "<duration></duration><hidden> ride</hidden>",
    updated: "Updated <time>{{time}}</time>",
    refreshing: "Refreshing...",
    refresh: "Refresh",
    loading: "Loading departures and destination times...",
    refreshError:
      "Could not refresh trip times. Showing the last received times; try again.",
    loadError: "Could not load trip times for these stops. Try again.",
    upcomingTrips: "Upcoming trips from {{from}} to {{to}}",
    tripLink: "<hidden>View trip departing at </hidden><departure></departure>",
    tripLinkWithArrival:
      "<hidden>View trip departing at </hidden><departure></departure> to <arrival></arrival>",
    departureStatus: "Departure: <status></status>",
    arrivalStatus: "Arrival: <status></status>",
    separator: " · ",
    tripGone:
      "This trip is no longer reported for these stops. It may have departed or its predictions may be unavailable.",
    chooseAnotherTrip: "Choose another trip",
    noTrips:
      "No upcoming boardable trips with reported times. Refresh or choose different stops.",
    someArrivalsMissing: "Some destination times are not yet reported.",
    updatesNote:
      "Updates every 30 seconds. Boarding and travel times are approximate. Canceled, uncertain and drop-off-only departures are excluded.",
  },
  plannerPaths: {
    mapError: "Trip paths could not be displayed.",
    placesAlongTrip: "Places along this trip",
    noGeometry:
      "Mapped trip geometry is not available yet. Walking-only trips need walking routes enabled.",
  },
  placeDestination: {
    label: "{{name}}: approximate arrival point",
    popup: "{{name}} - approximate arrival point",
  },
};

export default nearbyDirections;
