import { Button, FieldGroup } from "@wintermuted/ui-react";
import { searchStopCatalog } from "@overworld/trimet-client";
import type { StopCatalog, StopCatalogStop } from "@overworld/trimet-client";
import React, { useId, useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import "./StopSearch.scss";

const MATCH_LIMIT = 6;

/** Props for {@link StopSearch}. */
export interface StopSearchProps {
  /** The stops to search. Nothing can be found while it is left out. */
  catalog?: StopCatalog;
  /** Whether the stop catalog is loading. */
  loading: boolean;
  /** Whether the stop catalog failed to load. */
  error: boolean;
  /** Called when the user asks to load the stop catalog again. */
  onRetry: () => void;
  /** Renders the links shown next to a matching stop. */
  renderStopLinks: (stop: StopCatalogStop) => React.ReactNode;
  /** Links shown under the results. Nothing is shown when left out. */
  footer?: React.ReactNode;
  /** The ID of the search input. A generated ID is used when left out. */
  inputId?: string;
}

/**
 * Lets the user search TriMet stops by name or ID and shows up to six
 * matches, with an exact ID match first.
 */
export default function StopSearch({
  catalog,
  loading,
  error,
  onRetry,
  renderStopLinks,
  footer,
  inputId,
}: StopSearchProps) {
  const { t } = useTranslation("ui");
  const generatedId = useId();
  const id = inputId ?? generatedId;
  const titleId = `${id}-title`;
  const [query, setQuery] = useState("");
  const matches = useMemo(() => {
    if (!catalog) return [];
    const results = searchStopCatalog(catalog.stops, query);
    const exact = results.findIndex(
      (stop) => String(stop.locid) === query.trim(),
    );
    if (exact > 0) results.unshift(...results.splice(exact, 1));
    return results;
  }, [catalog, query]);
  const hasQuery = Boolean(query.trim());
  const partial =
    catalog &&
    (catalog.incompleteRouteCount > 0 ||
      catalog.incompleteDirectionCount > 0 ||
      catalog.invalidStopCount > 0);

  return (
    <section className="transit-search-primary" aria-labelledby={titleId}>
      <header>
        <h2 id={titleId}>{t("search.title")}</h2>
        <p>{t("search.intro")}</p>
      </header>
      <FieldGroup label={t("search.inputLabel")} htmlFor={id}>
        <input
          id={id}
          className="wm-input"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </FieldGroup>
      {!catalog && loading && !error && (
        <p role="status">{t("search.loading")}</p>
      )}
      {error && (
        <>
          <p role="alert">{t("search.loadError")}</p>
          <Button type="button" variant="secondary" onClick={onRetry}>
            {t("search.retry")}
          </Button>
        </>
      )}
      {partial && <p role="status">{t("search.partial")}</p>}
      {catalog && hasQuery && (
        <p role="status">
          {!matches.length
            ? t("search.noMatches")
            : matches.length > MATCH_LIMIT
              ? t("search.showingFirst", {
                  shown: MATCH_LIMIT,
                  total: matches.length,
                })
              : t("search.matches", { count: matches.length })}
        </p>
      )}
      {matches.length > 0 && (
        <ul className="transit-search-list" aria-label={t("search.results")}>
          {matches.slice(0, MATCH_LIMIT).map((stop) => (
            <li className="transit-search-result" key={stop.locid}>
              <div>
                <strong translate="no">{stop.desc}</strong>
                <small>
                  <Trans
                    t={t}
                    i18nKey="search.stopId"
                    values={{ id: stop.locid }}
                    components={{ id: <span translate="no" /> }}
                  />
                </small>
              </div>
              <div className="transit-search-links">
                {renderStopLinks(stop)}
              </div>
            </li>
          ))}
        </ul>
      )}
      {footer && <div className="transit-search-links">{footer}</div>}
    </section>
  );
}
