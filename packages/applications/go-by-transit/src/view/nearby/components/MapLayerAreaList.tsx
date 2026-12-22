import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatters } from "@overworld/i18n";
import type { MapBounds } from "@overworld/places/contextOverlays";

/** One feature of a map layer in a {@link MapLayerAreaList}. */
export interface AreaListItem {
  /** A key that's unique in the list. */
  key: string;
  /** The feature's name from the data, which isn't translated. */
  name: string;
  /** Detail text from the data, which isn't translated. */
  detail?: string;
  /** Whether the map draws the feature as a difficult connection. */
  caution?: boolean;
  /**
   * How many features in the area the item stands for, such as several
   * points at one intersection. Defaults to 1.
   */
  count?: number;
}

/**
 * Lists the features of a map layer that are in the current map area, as the
 * text alternative to the layer's drawing. The list is built when the user
 * opens it, and follows the map as it moves. A detail that every feature
 * shares is shown once, above the list. Shows nothing until the layer's data
 * and the map area are known.
 */
export default function MapLayerAreaList<Data>({
  label,
  data,
  bounds,
  list,
}: {
  /** The layer's name, as it's shown beside its checkbox. */
  label: string;
  /** The layer's loaded data. */
  data?: Data;
  /** The visible map area. */
  bounds?: MapBounds;
  /**
   * Returns the layer's features in `bounds`. Pass a function that doesn't
   * change between renders.
   */
  list: (data: Data, bounds: MapBounds) => AreaListItem[];
}) {
  const { t } = useTranslation();
  const { language } = useFormatters();
  const [open, setOpen] = useState(false);
  const items = useMemo(() => {
    if (!open || !data || !bounds) return [];
    const collator = new Intl.Collator(language);
    return list(data, bounds).sort((a, b) => collator.compare(a.name, b.name));
  }, [open, data, bounds, list, language]);
  if (!data || !bounds) return null;
  const sharedDetail =
    items.length > 1 &&
    items[0].detail &&
    items.every((item) => item.detail === items[0].detail)
      ? items[0].detail
      : undefined;
  return (
    <details
      className="transit-places-layer-area"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{t("nearbyPlaces.layers.inArea", { name: label })}</summary>
      {open && sharedDetail && (
        <p className="transit-places-layer-area-note" translate="no">
          {sharedDetail}
        </p>
      )}
      {open &&
        (items.length === 0 ? (
          <p>{t("nearbyPlaces.layers.noneInArea")}</p>
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item.key}>
                <span translate="no">{item.name}</span>
                {item.caution && (
                  <span className="transit-places-layer-area-note">
                    {t("nearbyPlaces.layers.cautionLine")}
                  </span>
                )}
                {(item.count ?? 1) > 1 && (
                  <span className="transit-places-layer-area-note">
                    {t("nearbyPlaces.layers.pointCount", { count: item.count })}
                  </span>
                )}
                {item.detail && !sharedDetail && (
                  <span
                    className="transit-places-layer-area-note"
                    translate="no"
                  >
                    {item.detail}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ))}
    </details>
  );
}
