import React from "react";
import {
  SourceProvenancePanel,
  type MapReferenceLayer,
  type SourceProvenanceRecord,
} from "@overworld/ui";
import FontAwesome from "react-fontawesome";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import type { Formatters } from "@overworld/i18n";
import {
  PLACE_CATEGORIES,
  type PlaceCategory,
  type PlaceSourceState,
} from "@overworld/places/catalog";
import { type NeighborhoodState } from "@overworld/places/neighborhoods";
import {
  LINE_OVERLAY_CATEGORIES,
  LINE_OVERLAY_INFO,
  type LineOverlayCategory,
  type LineOverlayControls,
} from "@overworld/places/lineOverlays";
import {
  CONTEXT_CATEGORIES,
  CONTEXT_OVERLAY_INFO,
  type ContextCategory,
  type ContextControls,
  type MapBounds,
} from "@overworld/places/contextOverlays";
import {
  contextOverlayName,
  lineOverlayName,
  placeCategoryName,
} from "../util/placeLabels";
import MapLayerAreaList from "./MapLayerAreaList";
import {
  contextItems,
  lineItems,
  neighborhoodItems,
} from "./mapLayerAreaItems";
import PlacesHelp from "./PlacesHelp";
import LoadStatus, { type LoadIssue } from "./PlacesLoadStatus";

/**
 * The neighborhood layer's load state and the controls for showing it on the
 * map.
 */
export type NeighborhoodControls = NeighborhoodState & {
  /** Whether neighborhood boundaries are shown. */
  shown: boolean;
  /** Called when the user turns the neighborhood layer on or off. */
  onShown: (shown: boolean) => void;
  /** Whether neighborhoods are drawn as filled polygons. */
  polygonsShown: boolean;
  /** Called when the user turns the neighborhood polygons on or off. */
  onPolygonsShown: (shown: boolean) => void;
  /** Whether the neighborhood layer failed to draw on the map. */
  mapError: boolean;
  /** Called when the user retries loading or drawing the neighborhoods. */
  onRetry: () => void;
};

/**
 * Returns the help text for a line overlay layer.
 *
 * @param t - The app's translate function.
 * @param category - The line overlay layer.
 */
function lineOverlayHelp(t: TFunction, category: LineOverlayCategory): string {
  switch (category) {
    case "park-trails":
      return t("nearbyPlaces.layers.lineHelp.parkTrails");
    case "bicycle-network":
      return t("nearbyPlaces.layers.lineHelp.bicycleNetwork");
    case "recommended-bike-routes":
      return t("nearbyPlaces.layers.lineHelp.recommendedBikeRoutes");
  }
}

/**
 * Returns the help text for a context overlay layer.
 *
 * @param t - The app's translate function.
 * @param category - The context overlay layer.
 */
function contextLayerHelp(t: TFunction, category: ContextCategory): string {
  switch (category) {
    case "street-trees":
      return t("nearbyPlaces.layers.contextHelp.streetTrees");
    case "sidewalks":
      return t("nearbyPlaces.layers.contextHelp.sidewalks");
    case "crossings":
      return t("nearbyPlaces.layers.contextHelp.crossings");
    case "crossing-deficiencies":
      return t("nearbyPlaces.layers.contextHelp.crossingDeficiencies");
  }
}

/** The numeric date format used for snapshot dates, such as 1/2/2026 in English. */
const SHORT_DATE: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "numeric",
  day: "numeric",
};

/**
 * Returns the source attribution shown for a data snapshot, with its dates
 * formatted for the user's locale.
 *
 * @param formatDate - Formats a date for the user's locale.
 * @param id - A unique id for the record.
 * @param label - The name of the data set shown to the user.
 * @param snapshot - The snapshot's source, license, ISO dates and coverage.
 *   The coverage text comes from the data source and is marked as not to be
 *   translated.
 */
function provenanceRecord(
  formatDate: Formatters["formatDate"],
  id: string,
  label: string,
  snapshot: {
    source: string;
    sourceUrl: string;
    license: string;
    licenseUrl: string;
    retrievedAt: string;
    sourceUpdatedAt?: string;
    coverage: string;
  },
): SourceProvenanceRecord {
  return {
    id,
    label,
    source: snapshot.source,
    sourceUrl: snapshot.sourceUrl,
    license: snapshot.license,
    licenseUrl: snapshot.licenseUrl,
    retrievedDate: formatDate(new Date(snapshot.retrievedAt), SHORT_DATE),
    updatedDate: snapshot.sourceUpdatedAt
      ? formatDate(new Date(snapshot.sourceUpdatedAt), SHORT_DATE)
      : undefined,
    coverage: <span translate="no">{snapshot.coverage}</span>,
  };
}

/**
 * Builds the map layer toggles, load issues and source attributions for the
 * places view.
 *
 * Leave out `neighborhoods` to get no layer toggles; leave out `lineOverlays`
 * or `contextOverlays` to skip those layers. Pass `t` and `formatters` from
 * the calling component so the text follows the user's language. Pass
 * `bounds`, the visible map area, to list the features of the neighborhood,
 * line and crossing deficiency layers in it under their toggles.
 *
 * @returns
 * - `layerIssues`: load or draw failures for shown layers.
 * - `layersLoading`: whether any shown layer is loading.
 * - `contextWarnings`: returns the zoom warnings for a context layer.
 * - `mapLayers`: the toggles for the map layer menu.
 * - `provenanceSources`: attributions for every loaded data set, context
 *   layers first.
 * - `contextSourceCount`: the number of context layer attributions.
 */
export function getPlaceLayerPresentation({
  sources,
  neighborhoods,
  lineOverlays,
  contextOverlays,
  bounds,
  t,
  formatters,
}: {
  sources: Record<PlaceCategory, PlaceSourceState>;
  neighborhoods?: NeighborhoodControls;
  lineOverlays?: LineOverlayControls;
  contextOverlays?: ContextControls;
  bounds?: MapBounds;
  t: TFunction;
  formatters: Formatters;
}) {
  const { formatDate, formatNumber, language } = formatters;
  const neighborhoodsLabel = t("nearbyPlaces.layers.neighborhoods");
  const neighborhoodIssues: LoadIssue[] =
    neighborhoods?.shown && (neighborhoods.error || neighborhoods.mapError)
      ? [
          {
            label: neighborhoodsLabel,
            message: !neighborhoods.error
              ? t("nearbyPlaces.layers.neighborhoodDrawError")
              : neighborhoods.snapshot
                ? t("nearbyPlaces.layers.neighborhoodLoadErrorSnapshot")
                : t("nearbyPlaces.layers.neighborhoodLoadError"),
            retry: neighborhoods.onRetry,
          },
        ]
      : [];
  const lineIssues: LoadIssue[] = lineOverlays
    ? LINE_OVERLAY_CATEGORIES.filter(
        (category) =>
          lineOverlays.shown[category] &&
          (lineOverlays.sources[category].error ||
            lineOverlays.mapErrors[category]),
      ).map((category) => {
        const name = lineOverlayName(t, category);
        const source = lineOverlays.sources[category];
        return {
          label: name,
          message: !source.error
            ? t("nearbyPlaces.layers.lineDrawError", { name })
            : source.snapshot
              ? t("nearbyPlaces.layers.lineLoadErrorSnapshot", { name })
              : t("nearbyPlaces.layers.lineLoadError", { name }),
          retry: () => lineOverlays.onRetry(category),
        };
      })
    : [];
  const contextIssues: LoadIssue[] = contextOverlays
    ? CONTEXT_CATEGORIES.filter(
        (category) =>
          contextOverlays.shown[category] &&
          (contextOverlays.sources[category].error ||
            contextOverlays.mapErrors[category]),
      ).map((category) => {
        const name = contextOverlayName(t, category);
        const source = contextOverlays.sources[category];
        return {
          label: name,
          message: source.error
            ? source.snapshot
              ? t("nearbyPlaces.layers.contextLoadErrorSnapshot", { name })
              : t("nearbyPlaces.layers.contextLoadError", { name })
            : source.snapshot
              ? t("nearbyPlaces.layers.contextDrawErrorSnapshot", { name })
              : t("nearbyPlaces.layers.contextDrawError", { name }),
          retry: () => contextOverlays.onRetry(category),
        };
      })
    : [];
  const layerIssues = [...neighborhoodIssues, ...lineIssues, ...contextIssues];
  const layersLoading =
    Boolean(neighborhoods?.shown && neighborhoods.loading) ||
    LINE_OVERLAY_CATEGORIES.some(
      (category) =>
        lineOverlays?.shown[category] && lineOverlays.sources[category].loading,
    ) ||
    CONTEXT_CATEGORIES.some(
      (category) =>
        contextOverlays?.shown[category] &&
        contextOverlays.sources[category].loading,
    );
  const contextWarnings = (category: ContextCategory) =>
    contextOverlays?.shown[category] &&
    contextOverlays.sources[category].zoomRequired
      ? [
          t("nearbyPlaces.layers.zoomWarning", {
            zoom: formatNumber(CONTEXT_OVERLAY_INFO[category].minZoom),
            name: contextOverlayName(t, category).toLocaleLowerCase(language),
          }),
        ]
      : [];

  const mapLayers: MapReferenceLayer[] = neighborhoods
    ? [
        {
          id: "neighborhoods",
          label: neighborhoodsLabel,
          checked: neighborhoods.shown,
          onChange: neighborhoods.onShown,
          icon: <FontAwesome name="map-o" aria-hidden="true" />,
          help: (
            <PlacesHelp
              label={neighborhoodsLabel.toLocaleLowerCase(language)}
              text={t("nearbyPlaces.layers.neighborhoodsHelp")}
            />
          ),
          status: (
            <LoadStatus
              label={t("nearbyPlaces.layers.neighborhoodsShort")}
              issues={neighborhoodIssues}
              loading={neighborhoods.shown && neighborhoods.loading}
            />
          ),
          children: (
            <>
              <label className="transit-places-category transit-places-polygon-toggle">
                <input
                  type="checkbox"
                  checked={neighborhoods.polygonsShown}
                  onChange={(event) =>
                    neighborhoods.onPolygonsShown(event.target.checked)
                  }
                />
                <span className="transit-places-layer-label">
                  {t("nearbyPlaces.layers.polygons")}
                </span>
              </label>
              <MapLayerAreaList
                label={neighborhoodsLabel}
                data={neighborhoods.snapshot}
                bounds={bounds}
                list={neighborhoodItems}
              />
            </>
          ),
        },
        ...(lineOverlays
          ? LINE_OVERLAY_CATEGORIES.map((category): MapReferenceLayer => ({
              id: category,
              label: lineOverlayName(t, category),
              checked: lineOverlays.shown[category],
              onChange: (shown) => lineOverlays.onShown(category, shown),
              className: "transit-places-line-toggle",
              swatch: {
                kind: "line",
                color: LINE_OVERLAY_INFO[category].color,
                dashed: category === "park-trails",
                className: `transit-place-line-swatch--${category}`,
              },
              help: (
                <PlacesHelp
                  label={lineOverlayName(t, category).toLocaleLowerCase(
                    language,
                  )}
                  text={lineOverlayHelp(t, category)}
                />
              ),
              status: (
                <LoadStatus
                  label={lineOverlayName(t, category)}
                  issues={lineIssues.filter(
                    (issue) => issue.label === lineOverlayName(t, category),
                  )}
                  loading={
                    lineOverlays.shown[category] &&
                    lineOverlays.sources[category].loading
                  }
                />
              ),
              children: (
                <MapLayerAreaList
                  label={lineOverlayName(t, category)}
                  data={lineOverlays.sources[category].snapshot}
                  bounds={bounds}
                  list={lineItems}
                />
              ),
            }))
          : []),
        ...(contextOverlays
          ? CONTEXT_CATEGORIES.map((category): MapReferenceLayer => ({
              id: category,
              label: contextOverlayName(t, category),
              checked: contextOverlays.shown[category],
              onChange: (shown) => contextOverlays.onShown(category, shown),
              className:
                "transit-places-line-toggle transit-places-context-toggle",
              swatch: {
                kind: "point",
                color: CONTEXT_OVERLAY_INFO[category].color,
                square: category === "sidewalks",
                className: `transit-place-context-swatch--${category}`,
              },
              help: (
                <PlacesHelp
                  label={contextOverlayName(t, category).toLocaleLowerCase(
                    language,
                  )}
                  text={contextLayerHelp(t, category)}
                />
              ),
              status: (
                <LoadStatus
                  label={contextOverlayName(t, category)}
                  issues={contextIssues.filter(
                    (issue) => issue.label === contextOverlayName(t, category),
                  )}
                  loading={
                    contextOverlays.shown[category] &&
                    contextOverlays.sources[category].loading
                  }
                  warnings={contextWarnings(category)}
                />
              ),
              children: category === "crossing-deficiencies" && (
                <MapLayerAreaList
                  label={contextOverlayName(t, category)}
                  data={contextOverlays.sources[category].snapshot}
                  bounds={bounds}
                  list={contextItems}
                />
              ),
            }))
          : []),
      ]
    : [];
  const contextSources = contextOverlays
    ? CONTEXT_CATEGORIES.flatMap((category) => {
        const index = contextOverlays.sources[category].index;
        return index
          ? [
              {
                ...provenanceRecord(
                  formatDate,
                  category,
                  contextOverlayName(t, category),
                  index,
                ),
                coverage: (
                  <Trans
                    t={t}
                    i18nKey="nearbyPlaces.layers.contextCoverage"
                    count={index.count}
                    values={{
                      total: formatNumber(index.count),
                      coverage: index.coverage,
                    }}
                    components={{
                      number: <span translate="no" />,
                      data: <span translate="no" />,
                    }}
                  />
                ),
              },
            ]
          : [];
      })
    : [];
  const provenanceSources: SourceProvenanceRecord[] = [
    ...contextSources,
    ...PLACE_CATEGORIES.flatMap((category) => {
      const snapshot = sources[category].snapshot;
      return snapshot
        ? [
            provenanceRecord(
              formatDate,
              category,
              placeCategoryName(t, category),
              snapshot,
            ),
          ]
        : [];
    }),
    ...(neighborhoods?.snapshot
      ? [
          provenanceRecord(
            formatDate,
            "neighborhoods",
            neighborhoodsLabel,
            neighborhoods.snapshot,
          ),
        ]
      : []),
    ...(lineOverlays
      ? LINE_OVERLAY_CATEGORIES.flatMap((category) => {
          const snapshot = lineOverlays.sources[category].snapshot;
          return snapshot
            ? [
                provenanceRecord(
                  formatDate,
                  category,
                  lineOverlayName(t, category),
                  snapshot,
                ),
              ]
            : [];
        })
      : []),
  ];
  return {
    layerIssues,
    layersLoading,
    contextWarnings,
    mapLayers,
    provenanceSources,
    contextSourceCount: contextSources.length,
  };
}

/** Links to the RLIS license agreement, with the translated link text as children. */
function RlisLicenseLink({ children }: { children?: React.ReactNode }) {
  return (
    <a
      href="https://rlisdiscovery.oregonmetro.gov/pages/open-database-license"
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  );
}

/**
 * Shows where the places data comes from, its licenses and a notice that
 * snapshots may be out of date. The RLIS license notice appears after the
 * first `noticeAfter` sources.
 */
export function PlaceSources({
  sources,
  noticeAfter,
}: {
  sources: SourceProvenanceRecord[];
  noticeAfter: number;
}) {
  const { t } = useTranslation();
  return (
    <SourceProvenancePanel
      sources={sources}
      noticeAfter={noticeAfter}
      description={<p>{t("nearbyPlaces.sources.description")}</p>}
      notice={
        <p>
          <Trans
            t={t}
            i18nKey="nearbyPlaces.sources.notice"
            components={{ anchor: <RlisLicenseLink /> }}
          />
        </p>
      }
    />
  );
}
