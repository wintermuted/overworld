import { Button } from "@wintermuted/ui-react";
import React, { useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useStopCatalog } from "@overworld/trimet-client/react";
import { useFormatters } from "@overworld/i18n";
import { useTimeDisplay } from "@overworld/ui";
import { Link } from "react-router-dom";
import {
  getStopCatalog,
  searchStopCatalog,
  type StopCatalog,
} from "../../api/trimet/stopCatalog";
import "./StopCatalogView.scss";

/** The most search results shown at once. */
const MAX_VISIBLE_STOPS = 100;

/** Props for {@link PartialCatalogWarning}. */
interface PartialCatalogWarningProps {
  /** The catalog whose missing or invalid data is described. */
  catalog: StopCatalog;
}

/**
 * Warns that the stop catalog is partial, saying which route directions,
 * routes and stop records are missing. Shows nothing when it's complete.
 */
function PartialCatalogWarning({ catalog }: PartialCatalogWarningProps) {
  const { t } = useTranslation();
  const { formatList } = useFormatters();
  const {
    incompleteDirectionCount,
    incompleteRouteCount,
    incompleteRouteNames,
    invalidStopCount,
  } = catalog;

  if (
    incompleteRouteCount <= 0 &&
    incompleteDirectionCount <= 0 &&
    invalidStopCount <= 0
  ) {
    return null;
  }

  return (
    <p className="transit-stop-catalog-warning" role="status">
      {t("stops.catalog.partial.title")}
      {incompleteDirectionCount > 0 && (
        <>
          {" "}
          {t("stops.catalog.partial.omittedDirections", {
            count: incompleteDirectionCount,
          })}
        </>
      )}
      {incompleteRouteCount > 0 && (
        <>
          {" "}
          {t("stops.catalog.partial.missingRoutes", {
            count: incompleteRouteCount,
          })}
        </>
      )}
      {incompleteRouteNames.length > 0 && (
        <>
          {" "}
          <Trans
            t={t}
            i18nKey="stops.catalog.partial.affectedRoutes"
            values={{
              routes: formatList(incompleteRouteNames, {
                type: "unit",
                style: "short",
              }),
            }}
            components={{ routes: <span translate="no" /> }}
          />
        </>
      )}
      {invalidStopCount > 0 && (
        <>
          {" "}
          {t("stops.catalog.partial.invalidStops", {
            count: invalidStopCount,
          })}
        </>
      )}{" "}
      {t("stops.catalog.partial.incomplete")}
    </p>
  );
}

/**
 * Lets the user search TriMet's stops by name or ID, and shows how complete
 * and how recent the stop catalog is.
 */
export default function StopCatalogView() {
  const { t } = useTranslation();
  const { formatDate, formatTime } = useTimeDisplay();
  const catalogState = useStopCatalog(getStopCatalog);
  const [search, setSearch] = useState("");

  const matchingStops = useMemo(
    () =>
      catalogState.catalog
        ? searchStopCatalog(catalogState.catalog.stops, search)
        : [],
    [catalogState.catalog, search],
  );
  const visibleStops = matchingStops.slice(0, MAX_VISIBLE_STOPS);
  const fetchedAt = catalogState.fetchedAt?.getTime();

  return (
    <section
      className="transit-stop-catalog"
      aria-labelledby="stop-catalog-title"
    >
      <header className="transit-stop-catalog-header">
        <div>
          <h2 id="stop-catalog-title">{t("stops.catalog.title")}</h2>
          {catalogState.catalog && (
            <p className="transit-stop-catalog-summary">
              {t("stops.catalog.summary", {
                stops: t("stops.catalog.uniqueStops", {
                  count: catalogState.catalog.stops.length,
                }),
                routes: t("stops.catalog.routes", {
                  count: catalogState.catalog.routeCount,
                }),
              })}
            </p>
          )}
        </div>
        <Button
          variant="secondary"
          disabled={catalogState.loading}
          onClick={catalogState.refresh}
        >
          {t("stops.catalog.refresh")}
        </Button>
      </header>

      <label
        className="transit-stop-catalog-search"
        htmlFor="stop-catalog-search"
      >
        {t("stops.catalog.searchLabel")}
        <input
          id="stop-catalog-search"
          className="wm-input"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          autoComplete="off"
        />
      </label>

      {catalogState.loading && (
        <p className="transit-stop-catalog-state" role="status">
          {catalogState.catalog
            ? t("stops.catalog.refreshing")
            : t("stops.catalog.loading")}
        </p>
      )}
      {catalogState.error && (
        <div className="transit-stop-catalog-state" role="alert">
          <p>
            {t("stops.catalog.loadFailed")}{" "}
            {catalogState.catalog
              ? t("stops.catalog.previousResults")
              : t("stops.catalog.checkConnection")}
          </p>
        </div>
      )}

      {catalogState.catalog && (
        <>
          <PartialCatalogWarning catalog={catalogState.catalog} />

          {fetchedAt !== undefined && (
            <p className="transit-stop-catalog-freshness">
              <Trans
                t={t}
                i18nKey="stops.catalog.received"
                values={{
                  time: t("stops.catalog.receivedTime", {
                    date: formatDate(fetchedAt),
                    time: formatTime(fetchedAt, undefined, true),
                  }),
                }}
                components={{
                  time: (
                    <time
                      dateTime={catalogState.fetchedAt.toISOString()}
                      translate="no"
                    />
                  ),
                }}
              />
            </p>
          )}

          {catalogState.catalog.stops.length === 0 ? (
            <p role="status">{t("stops.catalog.empty")}</p>
          ) : search.trim() ? (
            <>
              <div className="transit-stop-catalog-results-heading">
                <h3>{t("stops.catalog.results")}</h3>
                <span aria-live="polite">
                  {t("stops.catalog.matches", { count: matchingStops.length })}
                </span>
              </div>
              {matchingStops.length === 0 ? (
                <p role="status">{t("stops.catalog.noMatches")}</p>
              ) : (
                <>
                  {matchingStops.length > MAX_VISIBLE_STOPS && (
                    <p role="status">
                      {t("stops.catalog.showingFirst", {
                        max: MAX_VISIBLE_STOPS,
                      })}
                    </p>
                  )}
                  <ul className="transit-stop-catalog-results">
                    {visibleStops.map((stop) => (
                      <li key={stop.locid}>
                        <Link to={`/stop/${stop.locid}`}>
                          <span translate="no">{stop.desc}</span>
                          <small>
                            <Trans
                              t={t}
                              i18nKey="stops.catalog.stopId"
                              values={{ id: stop.locid }}
                              components={{ id: <span translate="no" /> }}
                            />
                          </small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : (
            <p role="status">{t("stops.catalog.prompt")}</p>
          )}
        </>
      )}

      <details className="transit-stop-catalog-about">
        <summary>{t("stops.catalog.about")}</summary>
        <p>{t("stops.catalog.aboutText")}</p>
      </details>
    </section>
  );
}
