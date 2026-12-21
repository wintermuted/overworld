import { useLocation } from "react-router-dom";
import * as places from "@overworld/places/catalog";

/** A café from OpenStreetMap, for the global Places search tests. */
export const cafe: places.InterestPlace = {
  id: "osm:cafe:node:1",
  category: "cafe",
  name: "Café Yarrow",
  coordinates: [-122.7, 45.6],
  address: "20 Northeast Broadway",
  siteType: "Cafe",
  arrival: "approximate",
  sourceUrl: "https://www.openstreetmap.org/node/1",
};
/** A bicycle rack from the City of Portland, in a category the Places map hides by default. */
export const bike: places.InterestPlace = {
  ...cafe,
  id: "portland:bike:rack-2",
  category: "bicycle-parking",
  name: "Broadway rack",
  siteType: undefined,
};
/** A City of Portland park, for the global Places search tests. */
export const park: places.InterestPlace = {
  ...cafe,
  id: "portland:park:3",
  category: "park",
  name: "Yarrow Park",
  siteType: undefined,
};
/** A nature reserve from OpenStreetMap that duplicates {@link park}. */
export const reserve: places.InterestPlace = {
  ...park,
  id: "osm:nature-reserve:way:4",
  category: "nature-reserve",
};

/** Returns loaded Places sources whose snapshots hold the given places, by category. */
export function loadedSources(records: places.InterestPlace[]) {
  const sources = places.emptyPlaceSources();
  places.PLACE_CATEGORIES.forEach((category) => {
    sources[category] = {
      loading: false,
      error: false,
      snapshot: {
        version: 1,
        category,
        retrievedAt: "2026-11-19T12:00:00Z",
        source: "Test source",
        sourceUrl: cafe.sourceUrl,
        license: "ODbL-1.0",
        licenseUrl: "https://opendatacommons.org/licenses/odbl/1-0/",
        coverage: "Test",
        places: records.filter((place) => place.category === category),
      },
    };
  });
  return sources;
}

/** Shows the router's current path and query string. */
export function LocationProbe() {
  const location = useLocation();
  return (
    <output data-location>
      {location.pathname}
      {location.search}
    </output>
  );
}
