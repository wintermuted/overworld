import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
import { parsePlaceSnapshot } from "@overworld/places/catalog";
import {
  placesPreset,
  placesViewSearch,
  readPlacesView,
} from "@overworld/places/discovery";
import {
  readSavedPlaces,
  SAVED_PLACES_KEY,
} from "@overworld/places/savedPlaces";

const cafes = require("../../../../public/data/places/cafes.json");

afterEach(() => localStorage.clear());

test("the public catalog and bookmark entry points agree on snapshot IDs", () => {
  const [cafe] = parsePlaceSnapshot(cafes, "cafe").places;
  localStorage.setItem(
    SAVED_PLACES_KEY,
    JSON.stringify([{ id: cafe.id, name: cafe.name }]),
  );
  expect(readSavedPlaces()).toEqual({ [cafe.id]: { name: cafe.name } });
});

test("saved places drop the English names once generated for places their source doesn't name", () => {
  localStorage.setItem(
    SAVED_PLACES_KEY,
    JSON.stringify([
      { id: "osm:playground:node:123", name: "Playground (OSM node 123)" },
      { id: "osm:public-art:way:45", name: "Artwork (OSM way 45)" },
      { id: "osm:playground:node:678", name: "Laurelhurst Play Area" },
      { id: "osm:skatepark:way:9" },
    ]),
  );
  expect(readSavedPlaces()).toEqual({
    "osm:playground:node:123": {},
    "osm:public-art:way:45": {},
    "osm:playground:node:678": { name: "Laurelhurst Play Area" },
    "osm:skatepark:way:9": {},
  });
});

test("the public discovery entry point round-trips a preset and viewport", () => {
  const view = placesPreset("cycling");
  const viewport = { center: [-122.68, 45.52] as [number, number], zoom: 13 };
  expect(readPlacesView(placesViewSearch(view, viewport))).toEqual({
    view,
    viewport,
  });
});
