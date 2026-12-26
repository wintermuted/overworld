import React, { useId, useMemo, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Button } from "@wintermuted/ui-react";
import {
  normalizePlaceSearch,
  searchPlaces,
  usePlaceCatalog,
} from "@overworld/places/catalog";
import { useStopCatalog } from "@overworld/trimet-client/react";
import { useFormatters } from "@overworld/i18n";
import {
  getStopCatalog,
  type StopCatalogStop,
} from "../../../api/trimet/stopCatalog";
import { placeCategoryName } from "../util/placeLabels";
import { placeName, placeSearchWords } from "../util/placeDataLabels";
import type { Location } from "../../../api/trimet/interfaces/types";
import PlacesLoadStatus, { placeSourceIssues } from "./PlacesLoadStatus";
import type { NearbySearchPoint } from "./useNearbyLocation";
import "./NearbyAreaSearch.scss";

/** The most stops, and separately places, listed for a search. */
const RESULT_LIMIT = 5;

/**
 * Returns the stops whose ID, name or other names contain every word of a
 * search, best matches first: an exact stop ID, then names that start with
 * the search, then the rest in catalog order.
 */
export function findStops(
  stops: StopCatalogStop[],
  search: string,
): StopCatalogStop[] {
  const query = normalizePlaceSearch(search.trim());
  if (!query) return [];
  const terms = query.split(/\s+/);
  const rank = (stop: StopCatalogStop) =>
    String(stop.locid) === query
      ? 0
      : normalizePlaceSearch(stop.desc).startsWith(query)
        ? 1
        : 2;
  return stops
    .filter((stop) => {
      const text = normalizePlaceSearch(
        `${stop.locid} ${stop.desc} ${stop.aliases.join(" ")}`,
      );
      return terms.every((term) => text.includes(term));
    })
    .map((stop, index) => ({ stop, index, rank: rank(stop) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ stop }) => stop);
}

/** Props for {@link NearbyAreaSearch}. */
interface NearbyAreaSearchProps {
  /** Called when the user chooses a stop or place to search around. */
  onChoose: (point: NearbySearchPoint) => void;
  /**
   * Whether Nearby is showing places, so choosing moves the map's area
   * rather than the stop search. Defaults to `false`.
   */
  placesMode?: boolean;
  /**
   * The current search point, used to list nearer places first. Without it,
   * places are listed by how well they match.
   */
  location?: Location;
  /**
   * The name of the stop or place Nearby is searching around, or `undefined`
   * when the search is around the device's location, the map center or a
   * dropped pin.
   */
  chosen?: string;
}

/**
 * Lets the user choose where Nearby searches by typing the name or ID of a
 * stop, or the name or address of a place, instead of moving the map. Stops
 * and places load the first time the search is opened. A status line names
 * the chosen stop or place until the search moves somewhere else.
 */
export default function NearbyAreaSearch({
  onChoose,
  placesMode = false,
  location,
  chosen,
}: NearbyAreaSearchProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const summary = useRef<HTMLElement>(null);
  return (
    <div className="transit-nearby-area-search">
      <details
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary ref={summary}>{t("nearbyPlaces.areaSearch.summary")}</summary>
        {open && (
          <NearbyAreaSearchForm
            location={location}
            onChoose={(point) => {
              onChoose(point);
              setOpen(false);
              summary.current?.focus();
            }}
          />
        )}
      </details>
      <p role="status" className="transit-nearby-area-search-chosen">
        {chosen && (
          <Trans
            t={t}
            i18nKey={
              placesMode
                ? "nearbyPlaces.areaSearch.chosenPlaces"
                : "nearbyPlaces.areaSearch.chosenStops"
            }
            values={{ name: chosen }}
            components={{ name: <strong translate="no" /> }}
          />
        )}
      </p>
    </div>
  );
}

/**
 * Shows the search box and the matching stops and places, and loads the
 * stop and place catalogs while it's shown.
 */
function NearbyAreaSearchForm({
  onChoose,
  location,
}: Pick<NearbyAreaSearchProps, "onChoose" | "location">) {
  const { t } = useTranslation();
  const { formatList } = useFormatters();
  const id = useId();
  const [query, setQuery] = useState("");
  const stopCatalog = useStopCatalog(getStopCatalog);
  const placeCatalog = usePlaceCatalog(true);
  const stops = useMemo(
    () => findStops(stopCatalog.catalog?.stops ?? [], query),
    [stopCatalog.catalog, query],
  );
  const longitude = location?.coords.longitude;
  const latitude = location?.coords.latitude;
  const searchWords = useMemo(
    () => placeSearchWords(t, formatList),
    [t, formatList],
  );
  const places = useMemo(
    () =>
      searchPlaces(
        placeCatalog.places,
        query,
        longitude === undefined || latitude === undefined
          ? undefined
          : [longitude, latitude],
        searchWords,
      ),
    [placeCatalog.places, query, longitude, latitude, searchWords],
  );
  const placeIssues = placeSourceIssues(
    placeCatalog.sources,
    placeCatalog.retry,
    t,
  );
  const loading =
    stopCatalog.loading ||
    Object.values(placeCatalog.sources).some(
      (source) => source.loading || (!source.snapshot && !source.error),
    );
  const count = stops.length + places.length;
  const shown =
    Math.min(stops.length, RESULT_LIMIT) +
    Math.min(places.length, RESULT_LIMIT);
  const status = !query.trim()
    ? t("nearbyPlaces.areaSearch.prompt")
    : count === 0
      ? loading
        ? t("nearbyPlaces.areaSearch.loading")
        : t("nearbyPlaces.areaSearch.none")
      : count > shown
        ? t("nearbyPlaces.areaSearch.matchesSome", { count, shown })
        : t("nearbyPlaces.areaSearch.matches", { count });
  return (
    <div className="transit-nearby-area-search-form">
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor={`${id}-query`}>
          {t("nearbyPlaces.areaSearch.label")}
        </label>
        <input
          id={`${id}-query`}
          type="search"
          className="wm-input"
          autoComplete="off"
          value={query}
          aria-describedby={`${id}-hint`}
          onChange={(event) => setQuery(event.target.value)}
        />
        <p id={`${id}-hint`}>{t("nearbyPlaces.areaSearch.hint")}</p>
      </form>
      <p role="status">{status}</p>
      {stopCatalog.error && (
        <p className="transit-nearby-area-search-error">
          {t("nearbyPlaces.areaSearch.stopsError")}{" "}
          <Button size="sm" variant="secondary" onClick={stopCatalog.refresh}>
            {t("nearbyPlaces.areaSearch.retryStops")}
          </Button>
        </p>
      )}
      <PlacesLoadStatus
        label={t("nearbyPlaces.areaSearch.places")}
        issues={placeIssues}
      />
      {stops.length > 0 && (
        <ul aria-label={t("nearbyPlaces.areaSearch.stops")}>
          {stops.slice(0, RESULT_LIMIT).map((stop) => (
            <li key={stop.locid}>
              <button
                type="button"
                onClick={() =>
                  onChoose({
                    name: stop.desc,
                    coordinates: [stop.lng, stop.lat],
                  })
                }
              >
                <span translate="no">{stop.desc}</span>
                <small>
                  {t("nearbyPlaces.areaSearch.stopId", { id: stop.locid })}
                  {stop.dir && (
                    <>
                      {" · "}
                      <span translate="no">{stop.dir}</span>
                    </>
                  )}
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {places.length > 0 && (
        <ul aria-label={t("nearbyPlaces.areaSearch.places")}>
          {places.slice(0, RESULT_LIMIT).map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() =>
                  onChoose({
                    name: placeName(t, place),
                    coordinates: place.coordinates,
                  })
                }
              >
                <span translate={place.name ? "no" : undefined}>
                  {placeName(t, place)}
                </span>
                <small>
                  {placeCategoryName(t, place.category)}
                  {place.address && (
                    <>
                      {" · "}
                      <span translate="no">{place.address}</span>
                    </>
                  )}
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
