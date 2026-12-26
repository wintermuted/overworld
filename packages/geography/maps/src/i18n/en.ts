/**
 * The English catalog for the `maps` namespace: the text `@overworld/maps`
 * writes into map markers, popups and tooltips. Apps add it to their i18next
 * resources as `maps`.
 */
const en = {
  controls: {
    toggleAttribution: "Toggle attribution",
    enterFullscreen: "Enter fullscreen",
    exitFullscreen: "Exit fullscreen",
    findMyLocation: "Find my location",
    locationNotAvailable: "Location not available",
    mapboxHomepage: "Mapbox homepage",
    map: "Map",
    resetBearing: "Reset bearing to north",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    ctrlScrollToZoom: "Use ctrl + scroll to zoom the map",
    cmdScrollToZoom: "Use ⌘ + scroll to zoom the map",
    twoFingersToMove: "Use two fingers to move the map",
  },
  popup: {
    close: "Close popup",
  },
  directions: {
    boardAt: "Board at: {{stop}}",
    boardAtWithId: "Board at: {{stop}} ({{id}})",
    getOffAt: "Get off at: {{stop}}",
    getOffAtWithId: "Get off at: {{stop}} ({{id}})",
    stopInfo: "Stop ID: {{id}} · Route {{route}}",
    setDestination: "Set as destination",
  },
  planner: {
    board: "Board",
    boardRoute: "Board: {{route}}",
    getOff: "Get off",
    getOffRoute: "Get off: {{route}}",
    actionAtStop: "{{action}} at {{stop}}",
    actionSeparator: "; ",
    stopName: "Stop {{id}}",
    stopId: "Stop ID: {{id}}",
  },
  stops: {
    stopId: "Stop ID: {{id}}",
    route: "Route: {{route}}",
    routes: "Routes: {{routes}}",
  },
  vehicle: {
    details: "Vehicle details",
    bus: "Bus {{id}}",
    train: "Train {{id}}",
    route: "Route",
    routeNumber: "Route {{route}}",
    direction: "Direction",
    directionRouteUnavailable: "{{direction}} (route details unavailable)",
    directionLoading: "{{direction}} (loading description...)",
    directionNotReported: "{{direction}} (description not reported)",
    trip: "Trip",
    destinationSign: "Destination sign",
    positionReported: "Position reported",
    routeDetails: "Route details",
    routeDetailsUnavailable: "Unavailable. Hover again to retry.",
    notReported: "Not reported",
    followTrip: "Follow trip",
    trackingUnavailable:
      "Trip tracking is unavailable because its trip or block ID was not reported.",
    clickHint: "Click the vehicle for trip actions.",
  },
  places: {
    cluster_one: "{{count, number}} place",
    cluster_other: "{{count, number}} places",
    clusterHint: "Click to explore these places.",
    placeHint: "Click for details and trip planning.",
    // A sidewalk's source codes, with the labels from the coded-value domains
    // of the PortlandMaps Sidewalks layer:
    // https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/77
    // Codes not listed here are shown as data.
    sidewalk: {
      type: "Type: {{value}}",
      material: "Material: {{value}}",
      rampStyle: "Ramp style: {{value}}",
      types: {
        BIKE: "Cycle track",
        CWLK: "Carriage walk",
        DOCK: "Dock",
        DVWY: "Driveway",
        ELEV: "Elevated",
        ERMP: "End ramp",
        LOO: "Loo foundation",
        MRMP: "Mid-block ramp",
        SURF: "Surface",
        TPAD: "Transit pad",
        UNK: "Unknown",
        VALT: "Vaulted",
      },
      materials: {
        AC: "Asphaltic concrete",
        BRIK: "Brick",
        CONC: "Concrete",
        GRVL: "Gravel",
        PAVR: "Pavers",
        UNK: "Unknown",
        WOOD: "Wood",
      },
      rampStyles: {
        DIAGONAL: "One ramp, two directions",
        DOUBLE: "Two ramps, two directions",
        ENDA: "End ramp, asphalt",
        ENDC: "End ramp, concrete",
        LANDING: "Dropped landing, two directions",
        MIDBLOCK: "Mid-block ramp",
        NONE: "No ramps",
        SINGLE: "One ramp, one direction",
        UNKNOWN: "Unknown",
      },
    },
    caution: {
      farmersMarket: "Schedules may be outdated; check before visiting.",
      communityGarden: "Plot access may require registration.",
      publicRestroom:
        "Availability is not live; closures or access restrictions may apply.",
      heritageTree:
        "May be on private land; view only from lawful public access.",
      groceryStore: "Check the current location and opening hours.",
      reuseRepair:
        "Confirm accepted items, appointments and access before visiting.",
      csaPickup:
        "Membership and arranged pickup may be required; not a public market.",
      bicycleParking: "Mapped rack, not live parking availability.",
      drinkingFountain:
        "Water service and potability are not verified; some assets are dog bowls.",
    },
    attribution: {
      openStreetMap: "{{name}} contributors ({{license}})",
      metro: "{{name}} data (license)",
    },
  },
};

export default en;
