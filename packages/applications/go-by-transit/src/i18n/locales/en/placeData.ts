/**
 * The English text the app writes about its place data, which holds only what
 * its sources say: names for places and features their sources don't name,
 * names for OpenStreetMap type values, context layers' notes, and what each
 * data set covers. Part of the `nearbyPlaces` text.
 */
const placeData = {
  contextFeatures: {
    unnamed: {
      streetTree: "Unidentified street tree",
      sidewalk: "Mapped sidewalk asset",
      crossing: "PedPDX mapped crossing",
      crossingDeficiency: "PedPDX crossing deficiency",
    },
    notes: {
      streetTree: "Source inventory record; not a shade or access guarantee.",
      crossing: "{{date}} planning inventory; not a safety guarantee.",
      crossingDeficiency: "Planning deficiency; not a live closure.",
    },
  },
  unnamed: {
    splashPad: "Splash pad with no name ({{element}})",
    playground: "Playground with no name ({{element}})",
    publicArt: "Artwork with no name ({{element}})",
    skatepark: "Skatepark with no name ({{element}})",
    sportsCourt: "Sports court with no name ({{element}})",
  },
  osmElement: {
    node: "OSM node {{id}}",
    way: "OSM way {{id}}",
    relation: "OSM relation {{id}}",
  },
  siteTypes: {
    sportsCourt: {
      basketball: "Basketball court",
      tennis: "Tennis court",
      pickleball: "Pickleball court",
      volleyball: "Volleyball court",
      beachvolleyball: "Beach volleyball court",
      badminton: "Badminton court",
      netball: "Netball court",
    },
    historicSite: {
      monument: "Monument",
      memorial: "Memorial",
      ruins: "Ruins",
      archaeologicalSite: "Archaeological site",
      building: "Historic building",
      locomotive: "Historic locomotive",
      ship: "Historic ship",
    },
    publicArt: {
      architecture: "Architecture",
      bust: "Bust",
      fountain: "Fountain",
      graffiti: "Graffiti",
      installation: "Installation",
      mosaic: "Mosaic",
      mural: "Mural",
      painting: "Painting",
      relief: "Relief",
      sculpture: "Sculpture",
      statue: "Statue",
      stone: "Stone",
      streetArt: "Street art",
    },
  },
  coverage: {
    park: "City parks system, including some properties outside city limits. Boundaries do not establish public access or entrances.",
    foodCartPod:
      "Named cart pods mapped as food courts within Portland's OSM administrative boundary. Incomplete; not live opening or closure information.",
    communityCenter:
      "Portland-addressed records, including nearby unincorporated areas. Public-serving community facilities, not only city-operated centers. Programs may have eligibility requirements or fees. Verify access with the center.",
    library:
      "Portland-addressed records, including nearby unincorporated areas. Older public-library points; Albina and Northwest relocations corrected against the official directory on {{date}}. Hillsdale omitted while listed closed for construction. Verify current location and hours with the library.",
    communityGarden:
      "City-managed community garden areas listed active in the source. Plots may require registration or have restricted access. Display points are not verified entrances.",
    farmersMarket:
      "Farmers markets listed active in the City source, not a complete or live directory. Seasonal dates and hours may be old; confirm the current schedule and location on the market website.",
    publicRestroom:
      "Parks-system restroom rooms, not a citywide directory. Source-closed rooms and records without mapped coordinates are excluded; unknown status is retained. Co-located rooms remain distinct. Listed hours and ADA information are not live or verified; seasonal closures, fees and building access restrictions may apply.",
    heritageTree:
      "Source-designated Heritage trees only; removed, merit and delisted records are excluded. Points mark trunks, not public entrances. Some trees are on private land or not visible from public paths. View only from lawful public access; do not enter private property.",
    groceryStore:
      "City full-service grocery inventory, including nearby locations. Source-closed stores are excluded. Existing status does not verify current operation, hours, stock or entrances.",
    reuseRepair:
      "Mapped Resourceful PDX reuse, repair, donation, swap and lending organizations within the app's Portland-area coverage. Unmapped records are omitted with refresh warnings. Not a complete or live directory. Confirm hours, eligibility, appointments, accepted items and fees before visiting or donating.",
    csaPickup:
      "Source-active CSA drop-offs with numbered site addresses within the app's Portland-area coverage. City-only, street-only and out-of-coverage records are omitted with refresh warnings. Separate farm offerings at the same site remain distinct. Membership, scheduled pickup and permission may be required; not a public market or live schedule.",
    bicycleParking:
      "Mapped bicycle-rack assets in the public right-of-way, not all bicycle parking. Each marker and cluster count represents racks, not spaces or parking areas. Separate racks at one location remain distinct. Capacity and cover are source-listed, not live availability, condition or security.",
    parkAmenities:
      "Source-active Portland Parks amenities, not a citywide directory. Each point represents an individual asset, not a park entrance. Removed and closed assets are excluded. Water service, potability, seasonal operation, availability, reservations, condition and accessible approaches are not verified.",
    culture:
      "Named museums, galleries, theatres and arts centres within Portland's OSM administrative boundary, classified by mapped tourism/amenity tags. Incomplete, community-maintained listings; unnamed, explicitly private and lifecycle-tagged inactive venues are excluded. Nearby same-name representations in the same category are combined. Points and footprint centres are approximate, not verified public entrances. Operation, hours, admission, reservations, accessibility and public access are not verified; confirm with the venue.",
    outings:
      "OpenStreetMap outing destinations within Portland's administrative boundary. Incomplete community-maintained listings; explicitly restricted and lifecycle-tagged inactive sites are excluded. Gardens require visitor/public access tags or a botanical/arboretum classification; community/residential gardens are excluded. Courts include mapped basketball, tennis, pickleball, volleyball, badminton and netball pitches, not all sports fields. Unnamed playgrounds, splash pads, courts, skateparks and artwork have descriptive OSM identity labels, not invented venue names. Nearby same-name node/footprint representations in each category are combined when addresses do not conflict; separate assets remain distinct. Equivalent existing parks/gardens/artwork are preferred in discovery when their categories are enabled; direct source links remain available. Approximate points, not verified public entrances. Access, opening hours, admission, reservations, accessibility and seasonal water operation are not verified.",
    neighborhoods:
      "Neighborhood association bylaw boundaries, including shared areas. For map context, not legal boundaries, entrances, or routing destinations.",
    parkTrails:
      "Existing mapped park trail centerlines in the Portland area. Excludes proposed, informal, closed, water, maintenance and retired CAT roads. Unspecified trail types are retained. Not verified current access, accessibility or permission to cycle. Unmapped and out-of-coverage segments are omitted with refresh warnings.",
    bicycleNetwork:
      "Source-active bicycle network segments without a retirement year. Includes mixed facility types, not only protected lanes. Planned, future-development recommendations, retired and undefined-status segments are excluded. Not live condition, direction or safety information. Unmapped and out-of-coverage segments are omitted with refresh warnings.",
    recommendedBikeRoutes:
      "The City's recommended cycling map, distinct from future-development recommendations in the Bicycle Network layer. Includes difficult and higher-traffic connections and direction-dependent facilities. Difficult, moderate/high-traffic and unclassified connections are marked for caution. Not a guarantee of low stress, protection, legal direction, current access or safety. Unmapped and out-of-coverage segments are omitted with refresh warnings.",
    streetTrees:
      "Street Tree Inventory active records, not just heritage trees. Points show inventory locations, not verified living trees, shade coverage, public entrances or permission to enter property. Unmapped records are omitted with refresh warnings.",
    sidewalks:
      "Mapped sidewalk asset polygons, including ramps, driveways, pads and mixed surface types. Display geometry is source-generalized with a {{tolerance}}-degree tolerance, roughly {{distance}}, with original geometry retained for tiny assets that collapse under generalization; not survey boundaries. Gaps in this inventory do not prove a sidewalk is absent. Not a current condition, obstruction or accessibility assessment. Unmapped records are omitted with refresh warnings.",
    crossings:
      "PedPDX planning points from the {{date}} data update where crossings meet the Pedestrian Priority Network. Includes unpainted hardscape crossings; not every city crossing and not a live safety or accessibility assessment. Unmapped records are omitted with refresh warnings.",
    crossingDeficiencies:
      "PedPDX arterial-crossing planning deficiencies. These are historical analysis findings, not live closures, a declaration that all other crossings are safe, or routing instructions. Unmapped records are omitted with refresh warnings.",
  },
};

export default placeData;
