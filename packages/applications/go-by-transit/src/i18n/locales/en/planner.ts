/** The English text for the trip planner page. */
const planner = {
  shortcutsUnavailable:
    "Could not read Home and Work shortcuts on this device.",
  savedStops: {
    home: "Home stop",
    work: "Work stop",
  },
  placesFailed: "Could not load this place category: {{category}}.",
  retryPlaces: "Retry loading places",
  finding: "Finding trips…",
  retryTrip: "Retry trip search",
  chooseBoth: "Choose an origin and a destination to see trip options.",
  completeBoth: "Complete both locations to plan this trip.",
  partial:
    "TriMet returned some incomplete itinerary details. Available trip information is shown.",
  historyUnavailable:
    "This trip could not be saved to recent journeys on this device.",
  empty:
    "No trips were found between these locations. Try another pair of locations.",
  messages: {
    placeUnverified:
      "The linked place could not be verified against its location snapshot. Retry loading places or enter your destination manually.",
    linkedLocationInvalid:
      "The linked location is invalid. Enter longitude, latitude (for example <example>-122.68, 45.52</example>).",
    sameStops: "Choose two different stops to plan a trip.",
    sameLocations: "Choose two different locations to plan a trip.",
    uncertainLocation:
      "TriMet could not identify the location. <detail>{{detail}}</detail>. Try a more specific name, a street address without city or state, or coordinates.",
    noTrip: "TriMet could not find a trip for these locations.",
    loadFailed: "Could not load trip options from TriMet.",
    noNearbyStop:
      "No TriMet stop was found within one mile. Enter a place, address, or coordinates instead.",
    locationFailed:
      "Could not use your location. Check browser permissions or enter a location manually.",
    checkOrigin:
      "Check the origin coordinates. Enter longitude, latitude (for example <example>-122.68, 45.52</example>).",
    checkDestination:
      "Check the destination coordinates. Enter longitude, latitude (for example <example>-122.68, 45.52</example>).",
    chooseEndpoints: "Choose an origin and a destination.",
  },
  form: {
    title: "Plan a trip",
    editStops: "Edit stops",
    editLocations: "Edit locations",
    boardingStop: "Boarding stop",
    destinationStop: "Destination stop",
    origin: "Origin",
    destination: "Destination",
    search: "Trip search",
    intro:
      "Plan between TriMet stops, street addresses, places, or coordinates.",
    confirmPlace:
      "Confirm the approximate arrival point below, or enter a public entrance address. Finding trips does not verify public access.",
    confirmPlaceDevice:
      "Confirm the approximate arrival point below, or enter a public entrance address. Finding trips does not verify public access. Origin uses your previously selected device location, not live tracking.",
    confirmPlaceArea:
      "Confirm the approximate arrival point below, or enter a public entrance address. Finding trips does not verify public access. Origin uses your previously selected map search center.",
    confirmPlacePin:
      "Confirm the approximate arrival point below, or enter a public entrance address. Finding trips does not verify public access. Origin uses your previously dropped pin.",
    recentUnavailable: "Recent trips are unavailable on this device.",
    recentTrips: "Recent trips",
    // A recent trip option's text, for typing to filter and for screen
    // readers.
    recentTrip: "{{from}} ({{fromId}}) to {{to}} ({{toId}})",
    // The same option as shown, with <from> and <to> around the stop names.
    recentTripShown:
      "<from>{{from}}</from> ({{fromId}}) to <to>{{to}}</to> ({{toId}})",
    chooseRecent: "Choose a recent trip",
    refreshingStops: "Refreshing stops…",
    loadingStops: "Loading TriMet stops…",
    catalogFailedCached:
      "The TriMet stop catalog could not be loaded. The previously loaded stops are still available.",
    catalogFailed:
      "The TriMet stop catalog could not be loaded. Check your connection and try again.",
    retryStops: "Retry loading stops",
    swap: "Swap origin and destination",
    privacy: "Nearest stop uses your location on this device only.",
    findingNearest: "Finding nearest stop…",
    searchHint: "Search by stop ID, stop name, route name, or common place.",
    submit: "Find trips",
  },
  endpoint: {
    originLocation: "Origin address, place, or coordinates",
    destinationLocation: "Destination address, place, or coordinates",
    nearestBoarding: "Use nearest stop to me for boarding",
    nearestDestination: "Use nearest stop to me for destination",
    approximatePoint:
      "Approximate map point; entrance not verified. Confirm or edit these coordinates before finding trips.",
    locationHint:
      "Try a street address without city or state, a place name, or longitude, latitude.",
    useBoardingStop: "Use a boarding stop",
    useDestinationStop: "Use a destination stop",
    otherOrigin: "Other origin options",
    otherDestination: "Other destination options",
    multipleMatches:
      "This stop name matches multiple platforms. Choose the correct stop from the results.",
    notFound:
      "The linked stop “<reference>{{reference}}</reference>” was not found. Search by stop name or ID and choose a result.",
  },
  results: {
    label: "Trip options",
    showingFor: "Showing results for <from>{{from}}</from> to <to>{{to}}</to>.",
    journey: "Journey directions",
    backToPlanning: "Back to planning",
    getDirections: "Get directions",
  },
};

export default planner;
