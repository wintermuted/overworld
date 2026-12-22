/** The English text for the nearby map, its controls and the nearby places pages. */
const nearbyPlaces = {
  categories: {
    park: "Parks",
    foodCartPod: "Food-cart pods",
    communityCenter: "Community centers",
    library: "Libraries",
    communityGarden: "Community gardens",
    farmersMarket: "Farmers markets",
    publicRestroom: "Public restrooms",
    heritageTree: "Heritage trees",
    groceryStore: "Grocery stores",
    reuseRepair: "Reuse & repair",
    csaPickup: "CSA pickups",
    bicycleParking: "Bicycle parking",
    drinkingFountain: "Drinking fountains",
    picnicSeating: "Picnic & seating",
    parkArtwork: "Park artwork",
    museum: "Museums",
    artGallery: "Art galleries",
    theatre: "Theatres",
    artsCentre: "Arts & cultural centres",
    viewpoint: "Viewpoints & observation decks",
    playground: "Playgrounds",
    splashPad: "Splash pads",
    historicSite: "Historic landmarks & monuments",
    publicArt: "Public art & murals",
    sportsCourt: "Sports courts",
    skatepark: "Skateparks",
    publicGarden: "Visitor gardens",
    natureReserve: "Nature reserves",
    cafe: "Cafés",
    bakery: "Bakeries",
  },
  categorySingular: {
    park: "Parks system site",
    foodCartPod: "Food-cart pod",
    communityCenter: "Community center",
    library: "Public library",
    communityGarden: "Community garden",
    farmersMarket: "Farmers market",
    publicRestroom: "Parks-system restroom",
    heritageTree: "Heritage tree",
    groceryStore: "Grocery store",
    reuseRepair: "Resourceful PDX organization",
    csaPickup: "CSA pickup site",
    bicycleParking: "Bicycle rack",
    drinkingFountain: "Parks drinking-fountain asset",
    picnicSeating: "Park table or bench",
    parkArtwork: "Park artwork asset",
    museum: "Museum",
    artGallery: "Art gallery",
    theatre: "Theatre / performing arts venue",
    artsCentre: "Arts / cultural centre",
    viewpoint: "Viewpoint / observation deck",
    playground: "Playground",
    splashPad: "Splash pad",
    historicSite: "Historic landmark / monument",
    publicArt: "Source-mapped artwork / mural",
    sportsCourt: "Sports court",
    skatepark: "Skatepark",
    publicGarden: "Visitor garden",
    natureReserve: "Nature reserve",
    cafe: "Café",
    bakery: "Bakery",
  },
  categoryGroups: {
    parks: "Parks & nature",
    food: "Food & markets",
    community: "Community & resources",
    culture: "Arts & culture",
    recreation: "Play & recreation",
    amenities: "Trip amenities",
  },
  lineOverlays: {
    parkTrails: "Park trails",
    bicycleNetwork: "Bicycle network",
    recommendedBikeRoutes: "Recommended bike routes",
  },
  contextOverlays: {
    streetTrees: "Street trees",
    sidewalks: "Sidewalks",
    crossings: "PedPDX crossings",
    crossingDeficiencies: "Crossing deficiencies",
  },
  presets: {
    parks: "Park day",
    errands: "Errands",
    cycling: "Bike outing",
  },
  scopes: {
    mapArea: "map area",
    savedView: "saved view",
    tripCorridor: "trip corridor",
  },
  launcher: {
    label: "Nearby options",
    title: "Nearby",
    explore: "Explore",
    exploreHint: "Find nearby stops and departures",
    planner: "Plan a trip",
    plannerHint: "Get directions between two places",
    places: "Places",
    placesHint: "Explore parks, food carts, gardens, markets, and more",
  },
  subNav: {
    label: "Nearby views",
    routes: "Routes ({{total}})",
    stops: "Stops ({{total}})",
  },
  view: {
    findingLocation: "Finding your location…",
    loadingStops: "Loading nearby stops…",
    preparingResults: "Preparing nearby results…",
    places: "Places",
    planner: "Plan a trip",
    explore: "Explore",
    placesRegion: "Nearby places",
    transitRegion: "Nearby transit",
    placesHelp:
      "Explore Portland places and practical stops. Filter by category or move the map to explore another area.",
    locationError:
      "Location unavailable. Check your browser permissions and try again, or search the map.",
    retryLocation: "Try my location again",
    stopsError: "Nearby stops could not be loaded.",
    retry: "Retry",
  },
  map: {
    transitLabel:
      "Map. The same stops and routes are in the Nearby transit list, and vehicles are in the Vehicle picker.",
    placesLabel:
      "Map. The same places are in the Nearby places list, and vehicles are in the Vehicle picker.",
    loading: "Loading map…",
    placesIn: "Places in {{area}}",
    droppedPin: "Dropped pin",
    mapCenter: "Map center",
    nearMe: "Near me",
    chooseArea: "Choose area",
    vehicles: "Vehicles",
    searchArea: "Search this area",
    dropPin: "Drop a pin at the map center",
    findMe: "Find near me",
    finding: "Finding your location",
    currentLocation: "Current location",
    locationError:
      "Current location is unavailable. Check browser permissions and retry, or keep browsing the map.",
    vehicleSymbolsError: "Vehicle symbols could not be displayed.",
    vehiclesLoading: "Loading vehicle positions...",
    vehiclesCurrent: "Reported vehicle positions",
    vehiclesEmpty: "No vehicles in this view.",
    vehiclesDelayed: "Waiting for fresh vehicle reports.",
    vehiclesError: "Vehicle updates are unavailable.",
    vehiclesPaused: "Vehicle updates paused.",
    updated: "Updated <time>{{time}}</time>",
    retryVehicles: "Retry vehicles",
    legend: "Vehicle symbols:",
    bus: "Bus",
    train: "Train",
  },
  radius: {
    label: "Search radius",
  },
  discovery: {
    label: "Discovery tools",
    viewError:
      "This shared Places view has invalid or unsupported settings. The current filters have not been replaced. Choose a preset or Reset filters to continue.",
    preset: "Discovery preset",
    customFilters: "Custom filters",
    defaultPlaces: "Default places",
    copyLink: "Copy view link",
    reset: "Reset filters",
    copied: "View link copied.",
    copyFailed: "The link could not be copied. Select and copy it below.",
    viewLink: "View link",
    linkScope:
      "Links include categories, layers, search and map position, not saved places or your current trip.",
    savedOnly: "Saved places only ({{total}})",
    savedOnlyHint:
      "Saved on this device. Shows matching saved places across Portland, not just this map area. Category and search filters still apply.",
    unavailableLabel: "Unavailable saved places",
    unavailableIntro:
      "These saved places are no longer in the current catalog:",
    remove: "Remove <name>{{name}}</name>",
    alongTrip: "Places along my trip",
    tripDistance: "Distance from mapped trip",
    tripHint:
      "Approximate straight-line distance, not walking distance, access or a reachable detour. Category and search filters still apply.",
    tripHintIncomplete:
      "Approximate straight-line distance, not walking distance, access or a reachable detour. Some trip legs have no mapped geometry and are excluded. Category and search filters still apply.",
    returnToPlanner: "Return to trip planner",
    findAlongTrip: "Find places along a trip",
    tripMapError:
      "The mapped trip could not be drawn. Distance filtering still uses its geometry.",
    retryTripLine: "Retry trip line",
  },
  sidebar: {
    coincident: "Locations at this point",
    dismiss: "Dismiss locations",
    details: "Place details",
    loading: "Loading place details...",
    loadError: "This place could not be loaded. Other places remain available.",
    retry: "Retry place",
    notFound:
      "Place not found. This location may no longer be in the current catalog.",
  },
  list: {
    heading: "Places nearby",
    savedPlaces: "Saved places",
    categories: "Place categories",
    mapMarkers: "Map markers",
    placeMarkers: "Place markers",
    markersError:
      "Place markers could not be drawn. You can still select places from this list.",
    mapLayers: "Map layers",
    search: "Search places in this {{area}}",
    chooseCategory: "Choose a category to show places.",
    preparing: "Preparing the map area...",
    noMatches:
      "No matching places in this {{area}}. Try another search, enable more categories, or change the discovery filters. Coverage is limited to the Portland parks system and mapped Portland places.",
    count_one: "{{count, number}} place in {{area}}",
    count_other: "{{count, number}} places in {{area}}",
    results: "Places in {{area}}",
    save: "Save <name>{{name}}</name>",
    unsave: "Unsave <name>{{name}}</name>",
    showMore_one: "Show more places ({{count, number}} remaining)",
    showMore_other: "Show more places ({{count, number}} remaining)",
  },
  details: {
    save: "Save place",
    remove: "Remove saved place",
    arrivalNotice:
      "Approximate map location, not a verified public entrance. Confirm your arrival point before finding trips.",
    planTrip: "Plan a trip here",
    yes: "Yes",
    no: "No",
    unknown: "Unknown",
    amenity: {
      label: "Park amenity information",
      title: "Source-listed amenity",
      drinkingFountain:
        "Water service, potability, seasonal operation and accessible approaches are not verified. Some listed assets are dog bowls. Check local signs and the fixture before relying on this stop.",
      picnicSeating:
        "Each marker represents an individual table or bench, not a reservable picnic area. Seating, availability, reservations, fees, condition and accessible approaches are not verified.",
      parkArtwork:
        "This is a Parks asset record, not a complete public-art directory or a verified artwork title. Current visibility, condition and public access are not verified.",
    },
    grocery:
      "Source-listed grocery store, not live opening or stock information. Confirm the current location and hours before traveling.",
    reuse: {
      label: "Reuse and repair services",
      title: "Source-listed services",
      items: "Items:",
      note: "This listing may be out of date. Confirm hours, eligibility, appointments, accepted items, and fees before visiting or bringing donations.",
    },
    csa: {
      label: "CSA pickup information",
      title: "Source-listed pickup",
      season: "Season:",
      products: "Products:",
      note: "Community-supported agriculture (CSA) pickups may require membership, scheduled collection, and permission to access the site. This is not a public market or a live schedule. Confirm the current pickup location and arrangements with the farm; do not enter private property without permission.",
    },
    bike: {
      label: "Bicycle rack information",
      title: "Source-listed rack",
      capacity: "Capacity:",
      spaces_one: "{{count, number}} space",
      spaces_other: "{{count, number}} spaces",
      covered: "Covered:",
      note: "Markers and cluster counts represent racks, not spaces. This is not live availability or a guarantee of condition, security, or access. Check the rack and local signs before parking. Trip planning does not reserve parking or select a cycling route.",
    },
    restroom: {
      label: "Restroom access",
      title: "Source-listed access",
      status: "Status:",
      listed: "Listed 24/7 in the source; not verified.",
      statusUnknown: "Opening status unknown.",
      ada: "ADA designation:",
      adaYes: "Yes (source-listed)",
      adaNo: "No (source-listed)",
      note: "Not live availability or a verified accessible route. Seasonal closures, fees, or building access restrictions may apply. Check with Portland Parks before relying on this stop.",
    },
    tree: {
      label: "Heritage tree access",
      setting: "Source-listed setting:",
      note: "This point marks the tree trunk, not a public entrance. Trees may be on private land or not visible from public paths. View only from lawful public access; do not enter private property.",
    },
    garden:
      "Garden plots may require registration and have restricted access. Check with Portland Parks before visiting.",
    culture: {
      label: "Cultural venue information",
      title: "Source-mapped venue",
      note: "This community-mapped listing is not live opening information. Admission, tickets, reservations, accessibility and public access are not verified. Confirm the current location, hours and visiting arrangements with the venue.",
    },
    outing: {
      label: "Outing destination information",
      siteType: "Source-listed type:",
      note: "This community-mapped listing is not live opening or availability information. Confirm public access, hours, fees and accessibility before visiting. Do not enter restricted property.",
      splashPad:
        "Water operation is seasonal and not verified. A mapped splash pad is not a drinking-water source or a guarantee that water is running.",
      facilities:
        "Mapped facilities do not establish current condition, age suitability, opening hours or availability. School and managed sites may have restricted access; check posted rules and reservations.",
      nature:
        "Use designated public entrances and paths. Conservation restrictions, tickets and seasonal closures may apply; this point does not establish a safe or accessible approach.",
      heritage:
        "View only from lawful public access. A source classification is not verified historic designation, an artwork title or permission to enter a building or site.",
    },
    market: {
      label: "Market schedule",
      title: "Source-listed schedule",
      note: "This snapshot may contain older seasonal dates and hours. Check the market website before traveling; this is not live opening information.",
      days: "Days:",
      season: "Season:",
      hours: "Hours:",
    },
  },
  layers: {
    neighborhoods: "Portland neighborhoods",
    neighborhoodsShort: "Neighborhoods",
    neighborhoodsHelp: "Boundaries and names; shared areas may overlap.",
    polygons: "Show neighborhood polygons",
    neighborhoodLoadError:
      "Neighborhood boundaries could not be loaded. Other places remain usable.",
    neighborhoodLoadErrorSnapshot:
      "Neighborhood boundaries could not be loaded. Other places remain usable. The previously loaded boundaries are still shown.",
    neighborhoodDrawError:
      "Neighborhood boundaries could not be drawn. Other places remain usable.",
    lineLoadError:
      "{{name}} could not be loaded. Other map layers and places remain usable.",
    lineLoadErrorSnapshot:
      "{{name}} could not be loaded. Other map layers and places remain usable. The previously loaded snapshot is still shown.",
    lineDrawError:
      "{{name}} could not be drawn. Other map layers and places remain usable.",
    contextLoadError:
      "{{name}} could not be loaded. Other places and layers remain usable.",
    contextLoadErrorSnapshot:
      "{{name}} could not be loaded. Other places and layers remain usable. A previously loaded area may still be shown.",
    contextDrawError:
      "{{name}} could not be drawn. Other places and layers remain usable.",
    contextDrawErrorSnapshot:
      "{{name}} could not be drawn. Other places and layers remain usable. A previously loaded area may still be shown.",
    lineHelp: {
      parkTrails:
        "Optional reference lines, not turn-by-turn routes. Trail access, bike permissions, directions, and closures are not verified.",
      bicycleNetwork:
        "Optional reference lines, not turn-by-turn routes. Trail access, bike permissions, directions, and closures are not verified. Blue shows active mixed bicycle facilities only; future and retired segments are excluded.",
      recommendedBikeRoutes:
        "Optional reference lines, not turn-by-turn routes. Trail access, bike permissions, directions, and closures are not verified. Red dashes: difficult, higher-traffic or unclassified connections. A recommendation is not a safety guarantee.",
    },
    contextHelp: {
      streetTrees:
        "Inventory context, not routing destinations. Hover for source details. Street trees do not establish shade or public access.",
      sidewalks:
        "Inventory context, not routing destinations. Hover for source details. Sidewalk gaps do not prove absence.",
      crossings:
        "Inventory context, not routing destinations. Hover for source details. Crossing points do not guarantee safety or accessibility.",
      crossingDeficiencies:
        "Inventory context, not routing destinations. Hover for source details. Orange points mark planning deficiencies, not live closures.",
    },
    zoomWarning: "Zoom in to level {{zoom}} or closer to see {{name}}.",
    contextCoverage_one:
      "<number>{{total}}</number> mapped feature; only tiles intersecting this map area load at the required zoom. <data>{{coverage}}</data>",
    contextCoverage_other:
      "<number>{{total}}</number> mapped features; only tiles intersecting this map area load at the required zoom. <data>{{coverage}}</data>",
  },
  sources: {
    description:
      "Snapshots are not live listings. Access, entrances, and opening hours are not verified. Mapped places may be missing or out of date.",
    notice:
      "Regional Land Information System data are a product of Metro and made publicly available according to the <anchor>RLIS license agreement</anchor>.",
  },
  loadStatus: {
    retry: "Retry {{name}}",
    loading: "Loading {{name}}...",
    error: "{{label}} error",
    warning: "{{label}} warning",
    sourceError:
      "{{name}} could not be loaded. The previously loaded snapshot is still shown.",
    sourceErrorNoSnapshot:
      "{{name}} could not be loaded. Other available places remain usable.",
  },
  help: {
    about: "About {{name}}",
  },
};

export default nearbyPlaces;
