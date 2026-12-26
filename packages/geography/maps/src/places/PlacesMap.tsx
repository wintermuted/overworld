import { Feature, FeatureCollection, Point } from "geojson";
import {
  GeoJSONSource,
  Map as MapboxMap,
  MapLayerMouseEvent,
  Popup,
} from "mapbox-gl";
import i18next from "i18next";
import React, { useEffect, useRef } from "react";
import {
  OSM_PLACE_CATEGORIES,
  InterestPlace,
  PLACE_CATEGORIES,
  PLACE_INFO,
  PlaceCategory,
} from "@overworld/places/catalog";
import { createPlaceIconImage } from "./placeIcons";
import { untranslated } from "../i18n/untranslated";

/** The properties of each place feature on the map. */
type PlaceProperties = {
  /** The place's id. */
  id: string;
  /** The place's name from its source, if the source names it. */
  name?: string;
};
/** Returns the id of the Mapbox source for a place category. */
const sourceId = (category: PlaceCategory) => `nearby-places-${category}`;
/**
 * Returns the ids of a category's Mapbox layers, in this order: clusters,
 * cluster counts, points, point icons and the selected-place ring.
 */
const layerIds = (category: PlaceCategory) =>
  ["clusters", "counts", "points", "icons", "selection"].map(
    (suffix) => `${sourceId(category)}-${suffix}`,
  );
/**
 * Returns the places in one category as map features.
 *
 * @param places - The places to choose from.
 * @param category - The category to keep.
 * @returns A point feature for each place in `category`, with its id and name.
 */
export function placeFeatures(
  places: InterestPlace[],
  category: PlaceCategory,
): FeatureCollection<Point, PlaceProperties> {
  return {
    type: "FeatureCollection",
    features: places
      .filter((place) => place.category === category)
      .map((place) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: place.coordinates },
        properties: { id: place.id, name: place.name },
      })),
  };
}

/**
 * Returns a caution to show under a place of this category in its preview,
 * such as that a market's schedule may be outdated, in the app's language.
 * Drinking fountains' caution comes after their amenity line, so it isn't
 * returned here.
 *
 * @returns The caution, or `undefined` when the category has none.
 */
function placeCaution(category: PlaceCategory) {
  const t = i18next.getFixedT(null, "maps");
  switch (category) {
    case "farmers-market":
      return t("places.caution.farmersMarket");
    case "community-garden":
      return t("places.caution.communityGarden");
    case "public-restroom":
      return t("places.caution.publicRestroom");
    case "heritage-tree":
      return t("places.caution.heritageTree");
    case "grocery-store":
      return t("places.caution.groceryStore");
    case "reuse-repair":
      return t("places.caution.reuseRepair");
    case "csa-pickup":
      return t("places.caution.csaPickup");
    case "bicycle-parking":
      return t("places.caution.bicycleParking");
    default:
      return undefined;
  }
}

/**
 * Returns the HTML attribution for a place category's source data, in the
 * app's language, for Mapbox's attribution control.
 */
function placeAttribution(category: PlaceCategory) {
  const t = i18next.getFixedT(null, "maps");
  if (
    ["park", "community-garden", "public-restroom", "heritage-tree"].includes(
      category,
    )
  ) {
    return untranslated("City of Portland, Bureau of Parks and Recreation");
  }
  if (
    ["farmers-market", "grocery-store", "reuse-repair", "csa-pickup"].includes(
      category,
    )
  ) {
    return untranslated(
      "City of Portland, Bureau of Planning and Sustainability",
    );
  }
  if (category === "bicycle-parking")
    return untranslated("City of Portland, Bureau of Transportation");
  if (OSM_PLACE_CATEGORIES.includes(category)) {
    return `<a href="https://www.openstreetmap.org/copyright">${t(
      "places.attribution.openStreetMap",
      { name: untranslated("OpenStreetMap"), license: untranslated("ODbL") },
    )}</a>`;
  }
  return `<a href="https://rlisdiscovery.oregonmetro.gov/pages/open-database-license">${t(
    "places.attribution.metro",
    { name: untranslated("Metro RLIS") },
  )}</a>`;
}

/** Returns a category's English name from {@link PLACE_INFO}. */
function englishCategoryName(
  category: PlaceCategory,
  form: "plural" | "singular",
): string {
  return form === "plural"
    ? PLACE_INFO[category].label
    : PLACE_INFO[category].singular;
}

/**
 * Returns a place's name from its source or, for a place its source doesn't
 * name, its category's English name for one place, from {@link PLACE_INFO}.
 */
function defaultPlaceName(place: InterestPlace): string {
  return place.name ?? englishCategoryName(place.category, "singular");
}

/**
 * Returns the title of a cluster of places, such as "3 places", from the
 * `maps` catalog. It doesn't name the category.
 */
function genericClusterTitle(_category: PlaceCategory, count: number): string {
  return i18next.getFixedT(null, "maps")("places.cluster", { count });
}

/** Props for {@link PlacesMap}. */
export interface PlacesMapProps {
  /** The map to draw on. Nothing is drawn until it is set. */
  map?: MapboxMap;
  /** The places to show. Each category is drawn as its own clustered layer. */
  places: InterestPlace[];
  /** The id of the place to ring as selected. Leave it out to ring none. */
  selectedId?: string;
  /** Called when the user clicks a single place, with its id. */
  onSelect: (id: string) => void;
  /**
   * Called when the user clicks places that can't be told apart on the map,
   * such as a cluster at the highest zoom, with their ids.
   */
  onCoincident: (ids: string[]) => void;
  /**
   * Called when the map stops moving, with the visible area as
   * `[west, south, east, north]` in degrees.
   */
  onBounds: (bounds: [number, number, number, number]) => void;
  /**
   * Called with `true` when the places can't be drawn or a click fails, and
   * with `false` when they are drawn.
   */
  onError: (error: boolean) => void;
  /**
   * Draws the icon for a category. Defaults to {@link createPlaceIconImage}.
   */
  createIconImage?: (category: PlaceCategory) => ImageData;
  /**
   * Returns a category's name in the current language, in the plural (such as
   * "Parks") or for one place (such as "Park"), for the preview popup.
   * Defaults to the English names in {@link PLACE_INFO}.
   */
  categoryName?: (
    category: PlaceCategory,
    form: "plural" | "singular",
  ) => string;
  /**
   * Returns the title of the preview popup for a cluster of `count` places in
   * a category, such as "3 parks", in the current language. Give each category
   * its own catalog message, so translators choose the noun's form for the
   * count. Defaults to the `maps` catalog's "3 places", which doesn't name the
   * category.
   */
  clusterTitle?: (category: PlaceCategory, count: number) => string;
  /**
   * Returns the name in the current language of a place its source doesn't
   * name, for the preview popup. Not called for a place with a `name`.
   * Defaults to its category's English name for one place, from
   * {@link PLACE_INFO}.
   */
  placeName?: (place: InterestPlace) => string;
}

/**
 * Draws places of interest on a Mapbox map as clustered, colored icons, with
 * a preview popup on hover. Renders nothing itself.
 */
export default function PlacesMap({
  map,
  places,
  selectedId,
  onSelect,
  onCoincident,
  onBounds,
  onError,
  createIconImage = createPlaceIconImage,
  categoryName = englishCategoryName,
  clusterTitle = genericClusterTitle,
  placeName = defaultPlaceName,
}: PlacesMapProps) {
  const latest = useRef({
    places,
    selectedId,
    onSelect,
    onCoincident,
    onBounds,
    onError,
    createIconImage,
    categoryName,
    clusterTitle,
    placeName,
  });
  latest.current = {
    places,
    selectedId,
    onSelect,
    onCoincident,
    onBounds,
    onError,
    createIconImage,
    categoryName,
    clusterTitle,
    placeName,
  };
  const update = useRef<() => void>(undefined);
  useEffect(() => {
    if (!map) return;
    let active = true;
    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      focusAfterOpen: false,
      offset: 18,
      className: "transit-place-hover-popup",
    });
    let hoveredKey: string | undefined;
    function hidePreview() {
      hoveredKey = undefined;
      popup.remove();
      map.getCanvas().style.cursor = "";
    }
    function reportBounds() {
      const bounds = map.getBounds();
      if (bounds)
        latest.current.onBounds([
          bounds.getWest(),
          bounds.getSouth(),
          bounds.getEast(),
          bounds.getNorth(),
        ]);
    }
    function refresh() {
      hidePreview();
      for (const category of PLACE_CATEGORIES) {
        const source = map.getSource(sourceId(category)) as
          | GeoJSONSource
          | undefined;
        const data = placeFeatures(latest.current.places, category);
        source?.setData(data);
        // Hide empty categories even while Mapbox retains previously rendered tiles.
        for (const id of layerIds(category)) {
          if (map.getLayer(id))
            map.setLayoutProperty(
              id,
              "visibility",
              data.features.length ? "visible" : "none",
            );
        }
        const selection = layerIds(category)[4];
        if (map.getLayer(selection))
          map.setFilter(selection, [
            "==",
            ["get", "id"],
            latest.current.selectedId || "",
          ]);
      }
    }
    update.current = refresh;
    function install() {
      reportBounds();
      try {
        for (const category of PLACE_CATEGORIES) {
          const source = sourceId(category);
          const image = `${source}-icon`;
          const [clusters, counts, points, icons, selection] =
            layerIds(category);
          if (!map.hasImage(image))
            map.addImage(image, latest.current.createIconImage(category), {
              pixelRatio: 2,
            });
          if (map.getSource(source)) continue;
          const color = PLACE_INFO[category].color;
          map.addSource(source, {
            type: "geojson",
            data: placeFeatures(latest.current.places, category),
            cluster: true,
            clusterRadius: 45,
            clusterMaxZoom: 14,
            attribution: placeAttribution(category),
          });
          map.addLayer({
            id: clusters,
            type: "circle",
            source,
            filter: ["has", "point_count"],
            paint: {
              "circle-color": color,
              "circle-radius": [
                "step",
                ["get", "point_count"],
                23,
                10,
                27,
                50,
                32,
              ],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
              "circle-emissive-strength": 1,
            },
          });
          map.addLayer({
            id: counts,
            type: "symbol",
            source,
            filter: ["has", "point_count"],
            layout: {
              "icon-image": image,
              "icon-size": 0.9,
              "icon-offset": [-12, 0],
              "icon-allow-overlap": true,
              "text-field": ["get", "point_count_abbreviated"],
              "text-size": 13,
              "text-anchor": "left",
              "text-offset": [0.35, 0],
              "text-allow-overlap": true,
              "icon-ignore-placement": true,
              "text-ignore-placement": true,
            },
            paint: { "text-color": "#ffffff", "text-emissive-strength": 1 },
          });
          map.addLayer({
            id: points,
            type: "circle",
            source,
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": color,
              "circle-radius": 13,
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 2,
              "circle-emissive-strength": 1,
            },
          });
          map.addLayer({
            id: icons,
            type: "symbol",
            source,
            filter: ["!", ["has", "point_count"]],
            layout: {
              "icon-image": image,
              "icon-size": 1,
              "icon-allow-overlap": true,
              "icon-ignore-placement": true,
            },
          });
          map.addLayer({
            id: selection,
            type: "circle",
            source,
            filter: ["==", ["get", "id"], latest.current.selectedId || ""],
            paint: {
              "circle-color": color,
              "circle-opacity": 0,
              "circle-radius": 18,
              "circle-stroke-color": color,
              "circle-stroke-width": 3,
              "circle-emissive-strength": 1,
            },
          });
        }
        latest.current.onError(false);
        refresh();
      } catch {
        latest.current.onError(true);
      }
    }
    async function click(event: MapLayerMouseEvent) {
      hidePreview();
      const layers = PLACE_CATEGORIES.flatMap((category) => [
        layerIds(category)[0],
        layerIds(category)[2],
      ]).filter((id) => map.getLayer(id));
      const features = map.queryRenderedFeatures(event.point, { layers });
      if (!features.length) return;
      const feature = features[0];
      try {
        if (feature.properties?.cluster && feature.geometry.type === "Point") {
          const source = map.getSource(feature.source) as GeoJSONSource;
          const zoom = await new Promise<number>((resolve, reject) =>
            source.getClusterExpansionZoom(
              Number(feature.properties.cluster_id),
              (error, value) => (error ? reject(error) : resolve(value)),
            ),
          );
          if (!active) return;
          if (zoom > map.getZoom() && map.getZoom() < map.getMaxZoom()) {
            map.easeTo({
              center: [
                feature.geometry.coordinates[0],
                feature.geometry.coordinates[1],
              ],
              zoom: Math.min(zoom, map.getMaxZoom()),
            });
          } else {
            const leaves = await new Promise<Feature[]>((resolve, reject) =>
              source.getClusterLeaves(
                Number(feature.properties.cluster_id),
                Number(feature.properties.point_count),
                0,
                (error, value) => (error ? reject(error) : resolve(value)),
              ),
            );
            if (active)
              latest.current.onCoincident(
                leaves.map((leaf) => String(leaf.properties.id)),
              );
          }
          return;
        }
        const ids = [
          ...new Set(
            features
              .filter((item) => !item.properties?.cluster)
              .map((item) => String(item.properties.id)),
          ),
        ];
        if (ids.length > 1) latest.current.onCoincident(ids);
        else latest.current.onSelect(ids[0]);
      } catch {
        if (active) latest.current.onError(true);
      }
    }
    function movePointer(event: MapLayerMouseEvent) {
      const layers = PLACE_CATEGORIES.flatMap((category) => [
        layerIds(category)[0],
        layerIds(category)[2],
      ]).filter((id) => map.getLayer(id));
      const features = layers.length
        ? map.queryRenderedFeatures(event.point, { layers })
        : [];
      const feature = features[0];
      if (!feature || feature.geometry.type !== "Point") {
        hidePreview();
        return;
      }
      map.getCanvas().style.cursor = "pointer";
      const key = `${feature.source}:${feature.properties.cluster_id ?? feature.properties.id}`;
      if (key === hoveredKey) return;
      const content = document.createElement("div");
      const title = document.createElement("strong");
      const description = document.createElement("p");
      const t = i18next.getFixedT(null, "maps");
      if (feature.properties.cluster) {
        const category = PLACE_CATEGORIES.find(
          (category) => sourceId(category) === feature.source,
        );
        if (!category) {
          hidePreview();
          return;
        }
        title.textContent = latest.current.clusterTitle(
          category,
          Number(feature.properties.point_count),
        );
        description.textContent = t("places.clusterHint");
      } else {
        const place = latest.current.places.find(
          (place) => place.id === feature.properties.id,
        );
        if (!place) {
          hidePreview();
          return;
        }
        if (place.name) {
          title.setAttribute("translate", "no");
          title.textContent = place.name;
        } else title.textContent = latest.current.placeName(place);
        description.textContent = latest.current.categoryName(
          place.category,
          "singular",
        );
        const line = (text: string, data = false) => {
          const span = document.createElement("span");
          if (data) span.setAttribute("translate", "no");
          span.textContent = text;
          description.append(document.createElement("br"), span);
        };
        if (place.address) line(place.address, true);
        const caution = placeCaution(place.category);
        if (caution) line(caution);
        if (place.amenityType) line(place.amenityStyle || place.amenityType);
        if (place.category === "drinking-fountain")
          line(t("places.caution.drinkingFountain"));
        const hint = document.createElement("p");
        hint.textContent = t("places.placeHint");
        content.append(hint);
      }
      content.prepend(title, description);
      const coordinates: [number, number] = [
        feature.geometry.coordinates[0],
        feature.geometry.coordinates[1],
      ];
      while (Math.abs(event.lngLat.lng - coordinates[0]) > 180)
        coordinates[0] += event.lngLat.lng > coordinates[0] ? 360 : -360;
      popup.setLngLat(coordinates).setDOMContent(content).addTo(map);
      hoveredKey = key;
    }
    map.on("style.load", install);
    map.on("moveend", reportBounds);
    map.on("click", click);
    map.on("mousemove", movePointer);
    map.on("movestart", hidePreview);
    map.getCanvas().addEventListener("mouseleave", hidePreview);
    install();
    return () => {
      active = false;
      update.current = undefined;
      map.off("style.load", install);
      map.off("moveend", reportBounds);
      map.off("click", click);
      map.off("mousemove", movePointer);
      map.off("movestart", hidePreview);
      map.getCanvas().removeEventListener("mouseleave", hidePreview);
      hidePreview();
      for (const category of PLACE_CATEGORIES) {
        for (const id of layerIds(category).reverse())
          if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(sourceId(category)))
          map.removeSource(sourceId(category));
        const image = `${sourceId(category)}-icon`;
        if (map.hasImage(image)) map.removeImage(image);
      }
    };
  }, [map]);
  useEffect(() => {
    try {
      update.current?.();
    } catch {
      onError(true);
    }
  }, [places, selectedId]);
  return null;
}
