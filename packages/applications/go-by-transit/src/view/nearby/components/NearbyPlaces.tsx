import { Button } from "@wintermuted/ui-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  GroupedPlaceCategoryFilters,
  MapReferenceLayerControls,
  PlaceResultRow,
} from "@overworld/ui";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { useFormatters } from "@overworld/i18n";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { placeIconDefinition } from "../util/mapbox/placeIcons";
import { Link } from "react-router";
import {
  InterestPlace,
  PLACE_CATEGORIES,
  PlaceCategory,
  PlaceFilters,
  PlaceSourceState,
  placeDetailLink,
} from "@overworld/places/catalog";
import "./NearbyPlaces.scss";
import {
  getPlaceLayerPresentation,
  PlaceSources,
  type NeighborhoodControls,
} from "./placeLayerPresentation";
import NearbyPlaceDetails from "./NearbyPlaceDetails";
import { LineOverlayControls } from "@overworld/places/lineOverlays";
import {
  CONTEXT_CATEGORIES,
  ContextControls,
  type MapBounds,
} from "@overworld/places/contextOverlays";
import { SavedPlaceControls } from "@overworld/places/savedPlaces";
import LoadStatus, { LoadIssue, placeSourceIssues } from "./PlacesLoadStatus";
import { savedPlacesErrorText } from "../../../i18n/errorText";
import { placeCategoryName, placeCategorySingular } from "../util/placeLabels";
import { placeName } from "../util/placeDataLabels";
import { CATEGORY_GROUPS, categoryGroupName } from "./placeCategoryGroups";

/** Props for {@link NearbyPlaces}. */
interface Props {
  /** The loading state of each place category's data source. */
  sources: Record<PlaceCategory, PlaceSourceState>;
  /** The selected categories and search text. */
  filters: PlaceFilters;
  /** Called when the user changes the categories or search text. */
  onFilters: (filters: PlaceFilters) => void;
  /** The places that match the filters in the current area. */
  visiblePlaces: InterestPlace[];
  /** The place whose details are shown. When left out, the list is shown. */
  selected?: InterestPlace;
  /**
   * Called when the user picks a place, with its id and whether to pan the map
   * to it.
   */
  onSelect: (id?: string, pan?: boolean) => void;
  /** The trip starting point as `[longitude, latitude]`, for planner links. */
  origin?: number[];
  /** How `origin` was chosen, for trip planner links. */
  originMode?: string;
  /** Called when the user asks to retry loading a place category. */
  onRetry: (category: PlaceCategory) => void;
  /** Whether place markers could not be drawn on the map. */
  mapError: boolean;
  /**
   * Called when the user asks to retry drawing place markers. When left out,
   * no retry button is shown.
   */
  onRetryMap?: () => void;
  /** Whether the map area is known, so places can be listed. */
  mapReady: boolean;
  /**
   * The visible map area, for the lists of map layer features in it. When
   * left out, the layers aren't listed.
   */
  mapBounds?: MapBounds;
  /** The line overlay layers, such as bike routes. */
  lineOverlays?: LineOverlayControls;
  /** The context overlay layers. */
  contextOverlays?: ContextControls;
  /**
   * Discovery tools shown in a collapsible section above the categories. When
   * left out, the section is hidden.
   */
  discovery?: React.ReactNode;
  /** The user's saved places. When left out, save buttons are hidden. */
  savedPlaces?: SavedPlaceControls;
  /**
   * The places view query string, kept in place links so they return to the
   * same view. Defaults to `""`.
   */
  viewSearch?: string;
  /**
   * The translated name of the area the places are in, shown in the list
   * heading and search label. Defaults to "map area".
   */
  areaLabel?: string;
  /**
   * The neighborhood layer controls. When left out, the map layers section is
   * hidden.
   */
  neighborhoods?: NeighborhoodControls;
}

/**
 * Lets the user browse places in the current area by category and search,
 * toggle map layers and save places, or shows the selected place's details.
 */
export default function NearbyPlaces({
  sources,
  filters,
  onFilters,
  visiblePlaces,
  selected,
  onSelect,
  origin,
  originMode,
  onRetry,
  mapError,
  onRetryMap,
  mapReady,
  mapBounds,
  neighborhoods,
  lineOverlays,
  contextOverlays,
  discovery,
  savedPlaces,
  viewSearch = "",
  areaLabel: areaLabelProp,
}: Props) {
  const { t } = useTranslation();
  const formatters = useFormatters();
  const areaLabel = areaLabelProp ?? t("nearbyPlaces.scopes.mapArea");
  const [limit, setLimit] = useState(40);
  const [sections, setSections] = useState({
    discovery: false,
    categories: false,
    layers: false,
  });
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  function toggleSection(section: keyof typeof sections, open: boolean) {
    setSections((previous) =>
      previous[section] === open ? previous : { ...previous, [section]: open },
    );
  }
  const heading = useRef<HTMLHeadingElement>(null);
  const browseHeading = useRef<HTMLHeadingElement>(null);
  const results = useRef<HTMLUListElement>(null);
  const previousSelection = useRef<string>(undefined);
  useEffect(() => {
    if (selected) heading.current?.focus();
    else if (previousSelection.current) {
      const result = Array.from(
        results.current?.querySelectorAll<HTMLAnchorElement>(
          "a[data-place-id]",
        ) || [],
      ).find((link) => link.dataset.placeId === previousSelection.current);
      (result || browseHeading.current)?.focus();
    }
    previousSelection.current = selected?.id;
  }, [selected?.id]);
  const sorted = useMemo(
    () =>
      [...visiblePlaces].sort((a, b) =>
        placeName(t, a).localeCompare(placeName(t, b)),
      ),
    [visiblePlaces, t],
  );
  useEffect(() => setLimit(40), [filters]);
  const loading = PLACE_CATEGORIES.some(
    (category) => sources[category].loading && filters[category],
  );
  const available = PLACE_CATEGORIES.some(
    (category) => sources[category].snapshot && filters[category],
  );
  const placeIssues = placeSourceIssues(sources, onRetry, t);
  const savedPlacesLabel = t("nearbyPlaces.list.savedPlaces");
  const placeMarkersLabel = t("nearbyPlaces.list.placeMarkers");
  const markerIssues: LoadIssue[] = mapError
    ? [
        {
          label: placeMarkersLabel,
          message: t("nearbyPlaces.list.markersError"),
          retry: onRetryMap,
        },
      ]
    : [];
  const savedIssues: LoadIssue[] = savedPlaces?.errorCode
    ? [
        {
          label: savedPlacesLabel,
          message: savedPlacesErrorText(t, savedPlaces.errorCode),
          retry: savedPlaces.retry,
        },
      ]
    : [];
  const {
    layerIssues,
    layersLoading,
    contextWarnings,
    mapLayers,
    provenanceSources,
    contextSourceCount,
  } = getPlaceLayerPresentation({
    sources,
    neighborhoods,
    lineOverlays,
    contextOverlays,
    bounds: mapBounds,
    t,
    formatters,
  });

  return (
    <section
      className="transit-places"
      // A selected place's details are a region of their own, named by the
      // place, so this one is only named while it lists the places.
      aria-labelledby={selected ? undefined : "nearby-places-heading"}
    >
      {!selected && (
        <>
          <h3
            id="nearby-places-heading"
            className="wm-sr-only"
            ref={browseHeading}
            tabIndex={-1}
          >
            {t("nearbyPlaces.list.heading")}
          </h3>
          {discovery && (
            <details
              className="transit-places-section"
              open={sections.discovery}
              onToggle={(event) =>
                toggleSection("discovery", event.currentTarget.open)
              }
            >
              <summary>
                {t("nearbyPlaces.discovery.label")}
                <LoadStatus label={savedPlacesLabel} issues={savedIssues} />
              </summary>
              {discovery}
            </details>
          )}
          <details
            className="transit-places-section"
            open={sections.categories}
            onToggle={(event) =>
              toggleSection("categories", event.currentTarget.open)
            }
          >
            <summary>
              {t("nearbyPlaces.list.categories")}
              {!sections.categories && (
                <LoadStatus
                  label={t("nearbyPlaces.list.categories")}
                  issues={[...placeIssues, ...markerIssues]}
                  loading={loading}
                />
              )}
            </summary>
            <GroupedPlaceCategoryFilters
              selected={Object.fromEntries(
                PLACE_CATEGORIES.map((category) => [
                  category,
                  filters[category],
                ]),
              )}
              onSelectionChange={(changes) =>
                onFilters({ ...filters, ...changes })
              }
              expandedGroups={expandedGroups}
              onExpandedGroupsChange={setExpandedGroups}
              status={
                sections.categories &&
                markerIssues.length > 0 && (
                  <div className="transit-places-layer-row">
                    <span>{t("nearbyPlaces.list.mapMarkers")}</span>
                    <LoadStatus
                      label={placeMarkersLabel}
                      issues={markerIssues}
                    />
                  </div>
                )
              }
              groups={CATEGORY_GROUPS.map((group) => ({
                id: group.id,
                label: categoryGroupName(t, group.id),
                icon: (
                  <FontAwesomeIcon
                    className={`transit-places-group-icon transit-place-icon--${group.colorCategory}`}
                    icon={group.icon}
                    aria-hidden="true"
                  />
                ),
                status: (
                  <LoadStatus
                    label={categoryGroupName(t, group.id)}
                    issues={placeIssues.filter((issue) =>
                      group.categories.some(
                        (category) =>
                          placeCategoryName(t, category) === issue.label,
                      ),
                    )}
                    loading={group.categories.some(
                      (category) =>
                        sources[category].loading && filters[category],
                    )}
                  />
                ),
                categories: group.categories.map((category) => ({
                  id: category,
                  label: placeCategoryName(t, category),
                  className: `transit-places-category--${category}`,
                  icon: (
                    <FontAwesomeIcon
                      icon={placeIconDefinition(category)}
                      aria-hidden="true"
                    />
                  ),
                  status: (
                    <LoadStatus
                      label={placeCategoryName(t, category)}
                      issues={placeIssues.filter(
                        (issue) =>
                          issue.label === placeCategoryName(t, category),
                      )}
                      loading={sources[category].loading}
                    />
                  ),
                })),
              }))}
            />
          </details>
          {neighborhoods && (
            <details
              className="transit-places-section"
              open={sections.layers}
              onToggle={(event) =>
                toggleSection("layers", event.currentTarget.open)
              }
            >
              <summary>
                {t("nearbyPlaces.list.mapLayers")}
                {!sections.layers && (
                  <LoadStatus
                    label={t("nearbyPlaces.list.mapLayers")}
                    issues={layerIssues}
                    loading={layersLoading}
                    warnings={CONTEXT_CATEGORIES.flatMap(contextWarnings)}
                  />
                )}
              </summary>
              <MapReferenceLayerControls layers={mapLayers} />
            </details>
          )}
          <label className="transit-places-search">
            {t("nearbyPlaces.list.search", { area: areaLabel })}
            <input
              type="search"
              className="wm-input"
              value={filters.search}
              maxLength={200}
              onChange={(event) =>
                onFilters({ ...filters, search: event.target.value })
              }
            />
          </label>
        </>
      )}
      {selected && (
        <NearbyPlaceDetails
          selected={selected}
          heading={heading}
          sources={sources}
          placeIssues={placeIssues}
          savedIssues={savedIssues}
          markerIssues={markerIssues}
          savedPlaces={savedPlaces}
          origin={origin}
          originMode={originMode}
          viewSearch={viewSearch}
        />
      )}
      {!selected && (
        <>
          {!PLACE_CATEGORIES.some((category) => filters[category]) ? (
            <p role="status">{t("nearbyPlaces.list.chooseCategory")}</p>
          ) : !mapReady ? (
            <p role="status">{t("nearbyPlaces.list.preparing")}</p>
          ) : available && !loading && sorted.length === 0 ? (
            <p role="status">
              {t("nearbyPlaces.list.noMatches", { area: areaLabel })}
            </p>
          ) : null}
          <p className="transit-places-count" role="status">
            {t("nearbyPlaces.list.count", {
              count: sorted.length,
              area: areaLabel,
            })}
          </p>
          <ul
            ref={results}
            className="transit-places-list"
            aria-label={t("nearbyPlaces.list.results", { area: areaLabel })}
          >
            {sorted.slice(0, limit).map((place) => (
              <PlaceResultRow
                key={place.id}
                name={placeName(t, place)}
                translatedName={!place.name}
                secondary={
                  place.address ? (
                    <span translate="no">{place.address}</span>
                  ) : (
                    placeCategorySingular(t, place.category)
                  )
                }
                icon={
                  <FontAwesomeIcon
                    icon={placeIconDefinition(place.category)}
                    aria-hidden="true"
                    className={`transit-place-icon transit-place-icon--${place.category}`}
                  />
                }
                trailing={<FontAwesome name="angle-right" aria-hidden="true" />}
                renderLink={(props) => (
                  <Link
                    {...props}
                    to={placeDetailLink(place.id, viewSearch)}
                    data-place-id={place.id}
                    onClick={(event) => {
                      if (
                        event.button !== 0 ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      onSelect(place.id, true);
                    }}
                  />
                )}
                action={
                  savedPlaces && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="transit-place-save"
                      aria-pressed={Boolean(savedPlaces.saved[place.id])}
                      onClick={() => savedPlaces.toggle(place)}
                    >
                      <FontAwesome
                        name={
                          savedPlaces.saved[place.id]
                            ? "bookmark"
                            : "bookmark-o"
                        }
                        aria-hidden="true"
                      />
                      <span className="wm-sr-only">
                        {savedPlaces.saved[place.id] ? (
                          <Trans
                            t={t}
                            i18nKey="nearbyPlaces.list.unsave"
                            values={{ name: placeName(t, place) }}
                            components={{
                              name: (
                                <span
                                  translate={place.name ? "no" : undefined}
                                />
                              ),
                            }}
                          />
                        ) : (
                          <Trans
                            t={t}
                            i18nKey="nearbyPlaces.list.save"
                            values={{ name: placeName(t, place) }}
                            components={{
                              name: (
                                <span
                                  translate={place.name ? "no" : undefined}
                                />
                              ),
                            }}
                          />
                        )}
                      </span>
                    </Button>
                  )
                }
              />
            ))}
          </ul>
          {sorted.length > limit && (
            <Button
              variant="secondary"
              onClick={() => setLimit((value) => value + 40)}
            >
              {t("nearbyPlaces.list.showMore", {
                count: sorted.length - limit,
              })}
            </Button>
          )}
        </>
      )}
      <PlaceSources
        sources={provenanceSources}
        noticeAfter={contextSourceCount}
      />
    </section>
  );
}
