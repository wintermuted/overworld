import { Button } from "@wintermuted/ui-react";
import { GlobalPlaceSearch, PlaceResultRow, UserText } from "@overworld/ui";
import React, { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import {
  normalizePlaceSearch,
  PLACE_CATEGORIES,
  placeDetailLink,
  searchPlaces,
  usePlaceCatalog,
} from "@overworld/places/catalog";
import PlacesLoadStatus, {
  placeSourceIssues,
} from "../../nearby/components/PlacesLoadStatus";
import { placeIconDefinition } from "../../nearby/util/mapbox/placeIcons";
import { placeCategoryName } from "../../nearby/util/placeLabels";
import { placeName, placeSearchWords } from "../../nearby/util/placeDataLabels";
import { useSharedDeviceLocation } from "../../../api/geolocation/geoLocateCurrentPosition";
import { getDistance } from "../../nearby/util/turfUtils";
import { METERS_PER_MILE, useFormatters } from "@overworld/i18n";
import "./GlobalPlacesSearch.scss";

/** The number of search results shown at first, and added by "Show more". */
const PAGE_SIZE = 10;

/**
 * Returns the straight-line distance between two points as a label in the
 * units the language uses, such as `"850 ft"`, `"1.2 mi"` or `"1.9 km"`.
 *
 * @param formatDistance - Formats a distance in meters for the language.
 * @param origin - The start, as `[longitude, latitude]`.
 * @param destination - The end, as `[longitude, latitude]`.
 */
function distanceLabel(
  formatDistance: (meters: number) => string,
  origin: readonly [number, number],
  destination: [number, number],
) {
  return formatDistance(
    getDistance([...origin], destination) * METERS_PER_MILE,
  );
}

/**
 * Returns the parts of `text` with the parts that match a search query wrapped
 * in `<mark>` elements.
 *
 * Matching ignores case and accents, and each word of the query is matched
 * separately, but the original characters of `text` are kept.
 */
function highlightMatches(text: string, query: string) {
  const normalized = normalizePlaceSearch(text);
  const matches = new Set<number>();
  for (const term of normalizePlaceSearch(query).split(/\s+/).filter(Boolean)) {
    let start = normalized.indexOf(term);
    while (start >= 0) {
      for (let index = start; index < start + term.length; index++)
        matches.add(index);
      start = normalized.indexOf(term, start + 1);
    }
  }
  const parts: { text: string; matched: boolean }[] = [];
  let offset = 0;
  for (const character of text) {
    const length = normalizePlaceSearch(character).length;
    const previous = parts[parts.length - 1];
    // Keep original accents, combining marks and surrogate pairs intact.
    const matched = length
      ? Array.from({ length }, (_, index) => matches.has(offset + index)).some(
          Boolean,
        )
      : previous?.matched || false;
    if (previous && previous.matched === matched) previous.text += character;
    else parts.push({ text: character, matched });
    offset += length;
  }
  return parts.map((part, index) =>
    part.matched ? <mark key={index}>{part.text}</mark> : part.text,
  );
}

/** Props for {@link Highlighted}. */
interface HighlightedProps {
  /** The text to show. */
  text: string;
  /** The search query whose matches are marked. */
  query: string;
}

/**
 * Shows text with the parts that match a search query marked, as an element
 * that a `<Trans>` component can hold.
 */
function Highlighted({ text, query }: HighlightedProps) {
  return <>{highlightMatches(text, query)}</>;
}

/**
 * Lets the user search places in every category across Portland, regardless
 * of the map filters.
 *
 * The place catalog is only loaded once the search is first opened. Results
 * show the distance from the user's shared location, if there is one.
 */
export default function GlobalPlacesSearch() {
  const { t } = useTranslation();
  const { formatDistance, formatList } = useFormatters();
  const [activated, setActivated] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const catalog = usePlaceCatalog(activated);
  const deviceLocation = useSharedDeviceLocation();
  const location = useLocation();
  const searchWords = useMemo(
    () => placeSearchWords(t, formatList),
    [t, formatList],
  );
  const matches = useMemo(
    () => searchPlaces(catalog.places, query, deviceLocation, searchWords),
    [catalog.places, query, deviceLocation, searchWords],
  );
  const issues = placeSourceIssues(catalog.sources, catalog.retry, t);
  const loading =
    activated &&
    PLACE_CATEGORIES.some(
      (category) =>
        catalog.sources[category].loading ||
        (!catalog.sources[category].snapshot &&
          !catalog.sources[category].error),
    );
  const hasQuery = Boolean(query.trim());

  useEffect(() => setOpen(false), [location]);
  useEffect(() => setLimit(PAGE_SIZE), [query]);
  return (
    <GlobalPlaceSearch
      query={query}
      onQueryChange={setQuery}
      open={open}
      onOpenChange={(next) => {
        if (next) setActivated(true);
        setOpen(next);
      }}
      hint={t("search.hint")}
      scope={t("search.scope")}
      loadStatus={
        <PlacesLoadStatus
          label={t("search.allPlaces")}
          issues={issues}
          loading={loading && !issues.length}
        />
      }
      status={
        !hasQuery
          ? t("search.prompt")
          : matches.length
            ? t(loading ? "search.showingSoFar" : "search.showing", {
                shown: Math.min(limit, matches.length),
                count: matches.length,
              })
            : loading
              ? t("search.loading")
              : issues.length
                ? t("search.noneLoaded")
                : t("search.none")
      }
      moreAction={
        hasQuery &&
        matches.length > limit && (
          <Button
            className="transit-global-search-more"
            size="sm"
            variant="secondary"
            onClick={() => setLimit((previous) => previous + PAGE_SIZE)}
          >
            {t("search.showMore", { count: matches.length - limit })}
          </Button>
        )
      }
    >
      {hasQuery && matches.length > 0 && (
        <ul
          aria-label={t("search.results")}
          className="transit-global-search-results"
        >
          {matches.slice(0, limit).map((place) => (
            <PlaceResultRow
              key={place.id}
              variant="search"
              name={highlightMatches(placeName(t, place), query)}
              translatedName={!place.name}
              secondary={
                place.address ? (
                  <span className="transit-global-search-place-line">
                    <Trans
                      i18nKey="search.categoryAndAddress"
                      components={{
                        category: (
                          <span className="transit-global-search-category">
                            <Highlighted
                              text={placeCategoryName(t, place.category)}
                              query={query}
                            />
                          </span>
                        ),
                        address: (
                          <UserText className="transit-global-search-address">
                            <Highlighted text={place.address} query={query} />
                          </UserText>
                        ),
                      }}
                    />
                  </span>
                ) : (
                  highlightMatches(placeCategoryName(t, place.category), query)
                )
              }
              icon={
                <FontAwesomeIcon
                  icon={placeIconDefinition(place.category)}
                  aria-hidden="true"
                  className={`transit-place-icon transit-place-icon--${place.category}`}
                />
              }
              renderLink={(props) => (
                <Link
                  {...props}
                  to={placeDetailLink(place.id)}
                  data-global-place={place.id}
                  onClick={() => setOpen(false)}
                />
              )}
              trailing={
                deviceLocation && (
                  <span className="transit-global-search-distance">
                    {distanceLabel(
                      formatDistance,
                      deviceLocation,
                      place.coordinates,
                    )}
                    <small>
                      <Trans
                        i18nKey="search.straightLine"
                        components={{ hidden: <span className="wm-sr-only" /> }}
                      />
                    </small>
                  </span>
                )
              }
            />
          ))}
        </ul>
      )}
    </GlobalPlaceSearch>
  );
}
