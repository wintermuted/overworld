import { Map as MapboxMap, Marker, Popup } from "mapbox-gl";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { InterestPlace } from "@overworld/places/catalog";
import { createPlaceIconElement } from "../util/mapbox/placeIcons";
import { placeName } from "../util/placeDataLabels";

/**
 * Marks a place's approximate arrival point on the map with its icon and a
 * label, and pans the map to it. Renders nothing itself, and does nothing
 * until both `map` and `place` are set.
 */
export default function NearbyPlaceDestination({
  map,
  place,
}: {
  map?: MapboxMap;
  place?: InterestPlace;
}) {
  const { t } = useTranslation();
  useEffect(() => {
    if (!map || !place) return;
    const name = placeName(t, place);
    const element = document.createElement("div");
    element.className = "transit-place-destination-marker";
    element.appendChild(createPlaceIconElement(place.category));
    element.setAttribute("role", "img");
    element.setAttribute(
      "aria-label",
      t("nearbyDirections.placeDestination.label", { name }),
    );
    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 18,
    }).setText(t("nearbyDirections.placeDestination.popup", { name }));
    const marker = new Marker({ element })
      .setLngLat(place.coordinates)
      .setPopup(popup)
      .addTo(map);
    map.easeTo({ center: place.coordinates });
    marker.togglePopup();
    return () => {
      popup.remove();
      marker.remove();
    };
  }, [map, place, t]);
  return null;
}
