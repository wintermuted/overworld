import {
  GeoJSONSource,
  Map as MapboxMap,
  MapLayerMouseEvent,
  Popup,
} from "mapbox-gl";
import i18next from "i18next";
import { useEffect, useRef } from "react";
import {
  CONTEXT_OVERLAY_INFO,
  ContextCategory,
  ContextSnapshot,
} from "@overworld/places/contextOverlays";
import { untranslated } from "../i18n/untranslated";

/** Returns the id of the Mapbox source for a context overlay category. */
export const contextSource = (category: ContextCategory) =>
  `nearby-context-${category}`;
/**
 * Draws one context overlay, such as sidewalks or street trees, on a Mapbox
 * map, with a popup on hover. Renders nothing itself.
 */
export default function ContextOverlayMap({
  map,
  snapshot,
  onError,
  featureName = (category) => CONTEXT_OVERLAY_INFO[category].label,
  featureNote = () => undefined,
}: {
  /** The map to draw on. Nothing is drawn until it is set. */
  map?: MapboxMap;
  /** The overlay's features. Its `category` picks how they are drawn. */
  snapshot: ContextSnapshot;
  /**
   * Called with the category and `true` when the overlay can't be drawn or
   * its data fails to load, or `false` when it is drawn.
   */
  onError: (category: ContextCategory, error: boolean) => void;
  /**
   * Returns the name in the current language shown in the popup of a feature
   * that has no name of its own, such as "Mapped sidewalk asset". Defaults to
   * the overlay's English name in {@link CONTEXT_OVERLAY_INFO}.
   */
  featureName?: (category: ContextCategory) => string;
  /**
   * Returns a note in the current language shown in the popup of every
   * feature of the overlay, such as "Planning deficiency; not a live
   * closure.", or `undefined` for none. Defaults to none.
   */
  featureNote?: (category: ContextCategory) => string | undefined;
}) {
  const latest = useRef(snapshot);
  latest.current = snapshot;
  const latestText = useRef({ featureName, featureNote });
  latestText.current = { featureName, featureNote };
  const category = snapshot.category;
  useEffect(() => {
    if (!map) return;
    const source = contextSource(category);
    const layer = source + "-features";
    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      focusAfterOpen: false,
      offset: 12,
      className: "transit-place-hover-popup",
    });
    const hide = () => popup.remove();
    function install() {
      try {
        if (!map.getSource(source))
          map.addSource(source, {
            type: "geojson",
            data: latest.current,
            attribution: untranslated("City of Portland"),
          });
        const order: ContextCategory[] = [
          "sidewalks",
          "street-trees",
          "crossings",
          "crossing-deficiencies",
        ];
        const next = order
          .slice(order.indexOf(category) + 1)
          .map((item) => contextSource(item) + "-features")
          .find((id) => map.getLayer(id));
        const before =
          next ||
          map
            .getStyle()
            ?.layers?.find(
              (item) =>
                item.id.startsWith("nearby-lines-") ||
                item.id === "nearby-trip-corridor" ||
                item.id.startsWith("nearby-places-"),
            )?.id;
        if (!map.getLayer(layer)) {
          if (category === "sidewalks")
            map.addLayer(
              {
                id: layer,
                type: "fill",
                source,
                paint: {
                  "fill-color": CONTEXT_OVERLAY_INFO[category].color,
                  "fill-opacity": 0.65,
                  "fill-emissive-strength": 1,
                },
              },
              before,
            );
          else
            map.addLayer(
              {
                id: layer,
                type: "circle",
                source,
                paint: {
                  "circle-color": CONTEXT_OVERLAY_INFO[category].color,
                  "circle-radius":
                    category === "crossing-deficiencies"
                      ? 6
                      : category === "crossings"
                        ? 4
                        : 2.5,
                  "circle-stroke-color": "#ffffff",
                  "circle-stroke-width": 1,
                  "circle-emissive-strength": 1,
                },
              },
              before,
            );
        }
        onError(category, !map.getLayer(layer));
      } catch {
        onError(category, true);
      }
    }
    function hover(event: MapLayerMouseEvent) {
      const relevant =
        map
          .getStyle()
          ?.layers?.filter(
            (item) =>
              item.id.startsWith("nearby-places-") ||
              item.id.startsWith("nearby-context-"),
          )
          .map((item) => item.id) || [];
      const feature = map.queryRenderedFeatures(event.point, {
        layers: relevant,
      })[0];
      if (feature?.source !== source) {
        hide();
        return;
      }
      const properties = feature.properties ?? {};
      const content = document.createElement("div");
      const title = document.createElement("strong");
      const name = properties.name;
      if (name) title.setAttribute("translate", "no");
      title.textContent = name || latestText.current.featureName(category);
      content.append(title);
      const codes = [properties.sidewalkType, properties.material].filter(
        Boolean,
      );
      if (codes.length) {
        const data = document.createElement("p");
        data.setAttribute("translate", "no");
        data.textContent = codes.join(" / ");
        content.append(data);
      }
      if (properties.rampStyle) {
        const ramp = document.createElement("p");
        const value = document.createElement("span");
        value.setAttribute("translate", "no");
        value.textContent = properties.rampStyle;
        ramp.append(i18next.getFixedT(null, "maps")("places.ramp"), " ", value);
        content.append(ramp);
      }
      const note = latestText.current.featureNote(category);
      if (note) {
        const paragraph = document.createElement("p");
        paragraph.textContent = note;
        content.append(paragraph);
      }
      popup.setLngLat(event.lngLat).setDOMContent(content).addTo(map);
    }
    function sourceError(event: { error: Error; sourceId?: string }) {
      if (event.sourceId === source) onError(category, true);
    }
    map.on("style.load", install);
    map.on("error", sourceError);
    map.on("mousemove", layer, hover);
    map.on("mouseleave", layer, hide);
    map.on("movestart", hide);
    install();
    return () => {
      map.off("style.load", install);
      map.off("error", sourceError);
      map.off("mousemove", layer, hover);
      map.off("mouseleave", layer, hide);
      map.off("movestart", hide);
      hide();
      if (map.getLayer(layer)) map.removeLayer(layer);
      if (map.getSource(source)) map.removeSource(source);
    };
  }, [map, category, onError]);
  useEffect(() => {
    try {
      (
        map?.getSource(contextSource(category)) as GeoJSONSource | undefined
      )?.setData(snapshot);
    } catch {
      onError(category, true);
    }
  }, [map, snapshot, category, onError]);
  return null;
}
