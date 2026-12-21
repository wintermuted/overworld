import {
  CULTURE_PLACE_CATEGORIES,
  OUTING_PLACE_CATEGORIES,
  type InterestPlace,
  type PlaceSnapshot,
} from "@overworld/places/catalog";
import type {
  LineOverlayCategory,
  LineOverlaySnapshot,
} from "@overworld/places/lineOverlays";
import type { NeighborhoodSnapshot } from "@overworld/places/neighborhoods";

/** A park from the City of Portland snapshot, for the nearby places tests. */
export const park: InterestPlace = {
  id: "portland:park:1",
  name: "Example Park",
  category: "park",
  coordinates: [-122.67, 45.52],
  arrival: "approximate",
  sourceUrl: "https://www.portlandmaps.com/",
};

/** A food cart pod from OpenStreetMap, for the nearby places tests. */
export const pod: InterestPlace = {
  id: "osm:way:2",
  name: "Example Food Carts",
  category: "food-cart-pod",
  coordinates: [-122.68, 45.53],
  arrival: "approximate",
  sourceUrl: "https://www.openstreetmap.org/way/2",
};

// Places in every category the nearby places views group, for their tests.
export const garden: InterestPlace = {
  ...park,
  id: "portland:garden:37d4ec75-92b5-47dd-8b36-b8717e7a2cc5",
  name: "Example Community Garden",
  category: "community-garden",
  parkPropertyId: 1,
};
export const market: InterestPlace = {
  ...pod,
  id: "portland:market:1",
  name: "Example Farmers Market",
  category: "farmers-market",
  marketDays: "Saturday",
  marketSeason: "May - October",
  marketHours: "9 a.m. - 1 p.m.",
};
export const restroom: InterestPlace = {
  ...park,
  id: "portland:restroom:1",
  name: "Example Park - Restroom A - Room 1",
  category: "public-restroom",
  restroomStatus: "listed-24-7",
  restroomAda: "unknown",
};
export const tree: InterestPlace = {
  ...park,
  id: "portland:tree:51",
  name: "Oregon white oak (Heritage Tree #51)",
  category: "heritage-tree",
  scientificName: "Quercus garryana",
  treeOwnership: "Private, Front Yard",
};
export const everydayPlaces: InterestPlace[] = [
  {
    ...park,
    id: "portland:grocery:1",
    name: "Example Grocer",
    category: "grocery-store",
  },
  {
    ...park,
    id: "portland:reuse:1",
    name: "Example Reuse",
    category: "reuse-repair",
    reuseServices: "Lending Library",
    reuseItems: "Tools",
  },
  {
    ...park,
    id: "portland:csa:1",
    name: "Example Farm",
    category: "csa-pickup",
    pickupSeason: "June - November",
    pickupProducts: "vegetables",
  },
  {
    ...park,
    id: "portland:bike:5220-1",
    name: "Bicycle rack 5220-1",
    category: "bicycle-parking",
    bikeSpaces: 2,
    bikeCovered: "yes",
  },
];
export const amenities: InterestPlace[] = [
  {
    ...park,
    id: "portland:drinking-fountain:1",
    category: "drinking-fountain",
    amenityType: "Drinking Fountain",
    amenityStyle: "Dog Bowl",
  },
  {
    ...park,
    id: "portland:picnic-seating:2",
    category: "picnic-seating",
    amenityType: "Bench",
  },
  {
    ...park,
    id: "portland:park-artwork:3",
    category: "park-artwork",
    amenityType: "Art Work",
  },
];
export const culturalPlaces: InterestPlace[] = CULTURE_PLACE_CATEGORIES.map(
  (category, i) => ({
    ...pod,
    id: `osm:${category}:node:${i + 1}`,
    category,
    name: `Example ${category}`,
  }),
);
export const outingPlaces: InterestPlace[] = OUTING_PLACE_CATEGORIES.map(
  (category, i) => ({
    ...pod,
    id: `osm:${category}:way:${i + 1}`,
    category,
    name: `Example ${category}`,
    siteType: "Example source type",
  }),
);
export const snapshot: PlaceSnapshot = {
  version: 1,
  category: "park",
  retrievedAt: "2026-11-18T12:00:00Z",
  source: "City of Portland",
  sourceUrl: "https://www.portlandmaps.com/",
  license: "PDDL-1.0",
  licenseUrl: "https://opendatacommons.org/licenses/pddl/1-0/",
  coverage: "Test parks",
  places: [park],
};
/** A neighborhood boundary snapshot with one area, from the same source as {@link snapshot}. */
export const neighborhoodSnapshot: NeighborhoodSnapshot = {
  type: "FeatureCollection",
  version: 1,
  retrievedAt: snapshot.retrievedAt,
  source: snapshot.source,
  sourceUrl: snapshot.sourceUrl,
  license: snapshot.license,
  licenseUrl: snapshot.licenseUrl,
  coverage: "Neighborhood bylaw boundaries, including shared areas",
  features: [
    {
      type: "Feature",
      id: "portland:neighborhood:1",
      properties: { name: "Example", shared: false, areaId: 1 },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-122.7, 45.5],
            [-122.6, 45.5],
            [-122.6, 45.6],
            [-122.7, 45.5],
          ],
        ],
      },
    },
  ],
};
/** Returns a line overlay snapshot of a category with one standard line. */
export const overlaySnapshot = (
  category: LineOverlayCategory,
): LineOverlaySnapshot => ({
  ...neighborhoodSnapshot,
  category,
  features: [
    {
      type: "Feature",
      id: `portland:${category}:1`,
      properties: {
        name: "Example line",
        kind: "standard",
        detail: "Source-listed facility",
      },
      geometry: {
        type: "LineString",
        coordinates: [
          [-122.7, 45.5],
          [-122.69, 45.51],
        ],
      },
    },
  ],
});
